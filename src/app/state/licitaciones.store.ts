import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONFIG } from '../core/config/app-config';
import { QuotaExceededError, mensajeDeError, pausa } from '../core/http/errors';
import { MercadoPublicoApi, TicketMissingError } from '../data-access/mercado-publico.api';
import { CalculadorCompatibilidad } from '../domain/calculador-compatibilidad';
import { Licitacion, LicitacionAnalizada } from '../domain/licitacion';
import { MapeadorLicitacion } from '../domain/mapeador-licitacion';
import { PoliticaVigencia } from '../domain/politica-vigencia';
import { crearDemoLicitaciones } from './demo-licitaciones';
import { EmpresasStore } from './empresas.store';

export type EstadoBarrido = 'inicial' | 'barriendo' | 'en-vivo' | 'demo';
export type FiltroLista = 'todos' | `concepto:${string}`;
/** Un número: las N más afines. `todas`: todas las vigentes, incluidas las sin afinidad o excluidas. */
export type ModoLista = 10 | 20 | 50 | 'todas';
export const OPCIONES_TOP: readonly ModoLista[] = [10, 20, 50, 'todas'];

export interface ResumenBarrido {
  readonly recibidas: number;
  readonly unicas: number;
  readonly antiguas: number;
  readonly activasDisponible: boolean;
  readonly vigentes: number;
  readonly descartadas: number;
  readonly errores: readonly string[];
  /** Candidatas cuyo detalle se leyó para puntuar por descripción y productos. */
  readonly detallesLeidos: number;
  readonly avisoDetalles: string;
}

/** Estado y casos de uso del barrido de licitaciones (pestaña Top). */
@Injectable({ providedIn: 'root' })
export class LicitacionesStore {
  private readonly config = inject(APP_CONFIG);
  private readonly api = inject(MercadoPublicoApi);
  private readonly mapeador = inject(MapeadorLicitacion);
  private readonly vigencia = inject(PoliticaVigencia);
  private readonly compatibilidad = inject(CalculadorCompatibilidad);
  private readonly empresas = inject(EmpresasStore);

  private readonly _licitaciones = signal<readonly Licitacion[]>([]);
  private readonly _estado = signal<EstadoBarrido>('inicial');
  private readonly _progreso = signal({ porcentaje: 0, texto: '' });
  private readonly _resumen = signal<ResumenBarrido | null>(null);
  private readonly _aviso = signal('');
  private readonly _seleccionado = signal<string | null>(null);
  /**
   * Orden de la lista en el momento de abrir una licitación. Mientras esté abierta, el detalle
   * que llega puede cambiar su puntaje, pero la lista no se reordena ni la saca de vista.
   */
  private readonly _congelada = signal<{ clave: string; codigos: readonly string[] } | null>(null);
  private readonly _cargandoDetalle = signal(false);
  private readonly _avisoDetalle = signal('');

  readonly estado = this._estado.asReadonly();
  readonly progreso = this._progreso.asReadonly();
  readonly resumen = this._resumen.asReadonly();
  readonly aviso = this._aviso.asReadonly();
  readonly cargandoDetalle = this._cargandoDetalle.asReadonly();
  readonly avisoDetalle = this._avisoDetalle.asReadonly();
  readonly filtro = signal<FiltroLista>('todos');
  readonly modo = signal<ModoLista>(10);

  /** 🟡 Licitaciones puntuadas para la empresa activa, de mayor a menor afinidad. */
  readonly analizadas = computed<readonly LicitacionAnalizada[]>(() => {
    const empresa = this.empresas.activa();
    return this._licitaciones()
      .map((l): LicitacionAnalizada => ({ ...l, ...this.compatibilidad.licitacion(l, empresa) }))
      .sort((a, b) => b.score - a.score || this.ordenPublicacion(a) - this.ordenPublicacion(b));
  });

  readonly afines = computed(() => this.analizadas().filter((l) => l.score > 0));

  readonly filtradas = computed(() => {
    const f = this.filtro();
    const lista = this.modo() === 'todas' ? this.analizadas() : this.afines();
    return f.startsWith('concepto:')
      ? lista.filter((l) => l.conceptos.includes(f.slice(9)))
      : lista;
  });

  /** Top N de afines o todas, según el puntaje actual. */
  private readonly ranking = computed(() =>
    this.modo() === 'todas' ? this.filtradas() : this.filtradas().slice(0, this.modo() as number),
  );

  /** Lo que se muestra: el ranking, o su orden congelado mientras hay una licitación abierta. */
  readonly visibles = computed<readonly LicitacionAnalizada[]>(() => {
    const congelada = this._congelada();
    if (!congelada || congelada.clave !== this.claveVista()) return this.ranking();
    const porCodigo = new Map(this.analizadas().map((l) => [l.codigo, l]));
    return congelada.codigos.flatMap((c) => porCodigo.get(c) ?? []);
  });

  readonly sinDetalle = computed(() => this.afines().filter((l) => !l.detalle).length);
  readonly seleccionada = computed(
    () => this.analizadas().find((l) => l.codigo === this._seleccionado()) ?? null,
  );

  readonly metricas = computed(() => {
    const lista = this.analizadas();
    return {
      total: lista.length,
      relevantes: this.afines().length,
      mejorScore: lista[0]?.score ?? 0,
    };
  });

  /** Afines por concepto del mapa de la empresa activa (solo los que tienen resultados). */
  readonly conteoConceptos = computed(() => {
    const lista = this.afines();
    return this.empresas
      .activa()
      .conceptos.map((c) => ({
        nombre: c.nombre,
        prioridad: c.prioridad,
        cantidad: lista.filter((l) => l.conceptos.includes(c.nombre)).length,
      }))
      .filter((c) => c.cantidad > 0);
  });

  /** 🟢 Barrido: últimos N días por fecha + consulta de vigentes antiguas. */
  async barrer(): Promise<void> {
    if (this._estado() === 'barriendo') return;
    this._estado.set('barriendo');
    this._aviso.set('');
    this.cerrar();
    this._resumen.set(null);

    const dias = this.config.barridoDias;
    const porCodigo = new Map<string, Licitacion>();
    const errores: string[] = [];
    let recibidas = 0;

    try {
      for (let i = 0; i < dias; i++) {
        this._progreso.set({
          porcentaje: Math.round((i / (dias + 1)) * 85),
          texto: `Barriendo día ${i + 1}/${dias}…`,
        });
        if (i > 0) await pausa(this.config.pausaEntreLlamadasMs);
        try {
          const fecha = new Date();
          fecha.setDate(fecha.getDate() - i);
          const listado = await this.api.porFecha(fecha);
          recibidas += listado.length;
          for (const raw of listado) {
            const l = this.mapeador.desdeListado(raw, i);
            const previa = porCodigo.get(l.codigo);
            if (l.codigo && !previa) porCodigo.set(l.codigo, l);
          }
        } catch (e) {
          if (e instanceof TicketMissingError) throw e;
          errores.push(mensajeDeError(e));
        }
      }

      let antiguas = 0;
      let activasDisponible = false;
      try {
        this._progreso.set({
          porcentaje: 88,
          texto: 'Buscando vigentes más antiguas (cierre amplio)…',
        });
        await pausa(this.config.pausaEntreLlamadasMs);
        const activas = await this.api.activas();
        activasDisponible = activas.length > 0;
        for (const raw of activas) {
          const l = this.mapeador.desdeListado(raw, null);
          if (l.codigo && !porCodigo.has(l.codigo)) {
            porCodigo.set(l.codigo, l);
            antiguas++;
          }
        }
      } catch {
        /* estado=activas no disponible: se informa en el resumen */
      }

      const unicas = [...porCodigo.values()];
      if (!unicas.length) {
        this.usarDemo(errores[0] ?? 'La API no devolvió licitaciones.');
        return;
      }
      const vigentes = unicas.filter((l) => this.vigencia.esVigente(l));
      this._licitaciones.set(vigentes);
      const lectura = await this.leerDetalleCandidatas();
      this._resumen.set({
        recibidas,
        unicas: unicas.length,
        antiguas,
        activasDisponible,
        vigentes: vigentes.length,
        descartadas: unicas.length - vigentes.length,
        errores,
        ...lectura,
      });
      this._estado.set('en-vivo');
    } catch (e) {
      this.usarDemo(mensajeDeError(e));
    } finally {
      this._progreso.set({ porcentaje: 100, texto: '' });
    }
  }

  /** 🟢 Lee el detalle de las siguientes `cantidad` afines sin detalle (botón "leer más"). */
  async cargarDetalles(cantidad: number): Promise<void> {
    if (this._cargandoDetalle()) return;
    this._cargandoDetalle.set(true);
    this._avisoDetalle.set('');
    try {
      const pendientes = this.afines()
        .filter((l) => !l.detalle && l.codigo)
        .slice(0, cantidad);
      const r = await this.leerDetalles(pendientes, (i, n) =>
        this._avisoDetalle.set(`Leyendo detalle ${i}/${n}…`),
      );
      this._avisoDetalle.set(r.aviso);
    } finally {
      this._cargandoDetalle.set(false);
    }
  }

  /**
   * El listado de MP solo trae el título. Para puntuar por descripción y productos (y
   * categoría ONU) se lee el detalle de las mejores candidatas por título.
   */
  private async leerDetalleCandidatas(): Promise<{
    detallesLeidos: number;
    avisoDetalles: string;
  }> {
    const candidatas = this.afines()
      .filter((l) => !l.detalle && l.codigo)
      .slice(0, this.config.detalleCandidatos);
    const r = await this.leerDetalles(candidatas, (i, n) =>
      this._progreso.set({
        porcentaje: 90 + Math.round((i / n) * 10),
        texto: `Leyendo detalle de las mejores candidatas ${i}/${n}…`,
      }),
    );
    return { detallesLeidos: r.leidos, avisoDetalles: r.aviso };
  }

  private async leerDetalles(
    lista: readonly Licitacion[],
    avance: (i: number, total: number) => void,
  ): Promise<{ leidos: number; aviso: string }> {
    let leidos = 0;
    try {
      for (const [i, l] of lista.entries()) {
        avance(i + 1, lista.length);
        const enCache = this.api.estaEnCache(l.codigo);
        const raw = await this.api.detalle(l.codigo);
        if (raw) {
          this.reemplazar(this.mapeador.conDetalle(l, raw));
          leidos++;
        }
        if (!enCache && i < lista.length - 1) await pausa(this.config.pausaDetalleMs);
      }
      return { leidos, aviso: '' };
    } catch (e) {
      return {
        leidos,
        aviso:
          e instanceof QuotaExceededError
            ? `Límite de la API (429) tras ${leidos} detalles. Espera unos minutos y reintenta.`
            : mensajeDeError(e),
      };
    }
  }

  /**
   * Abre una licitación (o la cierra si ya estaba abierta) y trae su detalle si falta. Al abrir
   * congela el orden de la lista para que no salte cuando el detalle cambie el puntaje.
   */
  async seleccionar(codigo: string): Promise<void> {
    if (this._seleccionado() === codigo) {
      this.cerrar();
      return;
    }
    const vista = this.visibles();
    this._congelada.set({ clave: this.claveVista(), codigos: vista.map((l) => l.codigo) });
    this._seleccionado.set(codigo);
    const l = this._licitaciones().find((x) => x.codigo === codigo);
    if (!l || l.detalle || this._estado() === 'demo') return;
    try {
      const raw = await this.api.detalle(codigo);
      if (raw) this.reemplazar(this.mapeador.conDetalle(l, raw));
    } catch {
      /* el detalle queda como no disponible */
    }
  }

  /** Cierra la licitación abierta y deja que la lista vuelva a ordenarse por puntaje. */
  cerrar(): void {
    this._seleccionado.set(null);
    this._congelada.set(null);
  }

  /** Lo que define una vista: empresa, filtro y cuántas mostrar. Si cambia, se descongela. */
  private claveVista(): string {
    return `${this.empresas.activa().id}|${this.filtro()}|${this.modo()}`;
  }

  private reemplazar(l: Licitacion): void {
    this._licitaciones.update((lista) => lista.map((x) => (x.codigo === l.codigo ? l : x)));
  }

  /** Para desempatar: primero las recién publicadas; las anteriores a la ventana al final. */
  private ordenPublicacion(l: Licitacion): number {
    return l.diasPublicada ?? Number.MAX_SAFE_INTEGER;
  }

  private usarDemo(motivo: string): void {
    this._licitaciones.set(
      crearDemoLicitaciones().map(({ raw, diasPublicada }) =>
        this.mapeador.desdeListado(raw, diasPublicada),
      ),
    );
    this._aviso.set(`Modo demo: ${motivo}`);
    this._estado.set('demo');
  }
}
