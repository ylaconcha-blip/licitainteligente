import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONFIG } from '../core/config/app-config';
import { QuotaExceededError, mensajeDeError, pausa } from '../core/http/errors';
import { MercadoPublicoApi, TicketMissingError } from '../data-access/mercado-publico.api';
import { AnalizadorRiesgo } from '../domain/analizador-riesgo';
import { CalculadorCompatibilidad } from '../domain/calculador-compatibilidad';
import { Licitacion, LicitacionAnalizada } from '../domain/licitacion';
import { MapeadorLicitacion } from '../domain/mapeador-licitacion';
import { PoliticaVigencia } from '../domain/politica-vigencia';
import { AlertasStore } from './alertas.store';
import { crearDemoLicitaciones } from './demo-licitaciones';
import { EmpresasStore } from './empresas.store';

export type EstadoBarrido = 'inicial' | 'barriendo' | 'en-vivo' | 'demo';
export type FiltroLista = 'todos' | 'alertas' | 'riesgo' | `subrubro:${string}`;
export type ModoLista = 'top' | 'todas';

export interface ResumenBarrido {
  readonly recibidas: number;
  readonly unicas: number;
  readonly antiguas: number;
  readonly activasDisponible: boolean;
  readonly vigentes: number;
  readonly descartadas: number;
  readonly errores: readonly string[];
}

/** Estado y casos de uso del barrido de licitaciones (pestaña Top). */
@Injectable({ providedIn: 'root' })
export class LicitacionesStore {
  private readonly config = inject(APP_CONFIG);
  private readonly api = inject(MercadoPublicoApi);
  private readonly mapeador = inject(MapeadorLicitacion);
  private readonly vigencia = inject(PoliticaVigencia);
  private readonly riesgo = inject(AnalizadorRiesgo);
  private readonly compatibilidad = inject(CalculadorCompatibilidad);
  private readonly empresas = inject(EmpresasStore);
  private readonly alertas = inject(AlertasStore);

  private readonly _licitaciones = signal<readonly Licitacion[]>([]);
  private readonly _estado = signal<EstadoBarrido>('inicial');
  private readonly _progreso = signal({ porcentaje: 0, texto: '' });
  private readonly _resumen = signal<ResumenBarrido | null>(null);
  private readonly _aviso = signal('');
  private readonly _seleccionado = signal<string | null>(null);
  private readonly _cargandoDetalle = signal(false);
  private readonly _avisoDetalle = signal('');

  readonly estado = this._estado.asReadonly();
  readonly progreso = this._progreso.asReadonly();
  readonly resumen = this._resumen.asReadonly();
  readonly aviso = this._aviso.asReadonly();
  readonly cargandoDetalle = this._cargandoDetalle.asReadonly();
  readonly avisoDetalle = this._avisoDetalle.asReadonly();
  readonly filtro = signal<FiltroLista>('todos');
  readonly modo = signal<ModoLista>('top');

  /** 🟡 Licitaciones con puntaje, riesgo y alertas para la empresa activa, de mayor a menor puntaje. */
  readonly analizadas = computed<readonly LicitacionAnalizada[]>(() => {
    const empresa = this.empresas.activa();
    const alertas = this.alertas.delaEmpresa();
    return this._licitaciones()
      .map((l): LicitacionAnalizada => {
        const score = this.compatibilidad.licitacion(l, empresa);
        return {
          ...l,
          score,
          subrubro: this.compatibilidad.subrubro(l, empresa),
          riesgo: this.riesgo.analizar({
            ...l,
            rutsAdjudicados: l.detalle?.items.map((i) => i.rutProveedor).filter(Boolean) ?? [],
          }),
          tieneAlerta: this.alertas.coincide(l.nombre, score, l.montoEstimado, alertas),
        };
      })
      .sort((a, b) => b.score - a.score);
  });

  readonly filtradas = computed(() => {
    const f = this.filtro();
    const lista = this.analizadas();
    if (f === 'alertas') return lista.filter((l) => l.tieneAlerta);
    if (f === 'riesgo') return lista.filter((l) => l.riesgo.score > 20);
    if (f.startsWith('subrubro:')) return lista.filter((l) => l.subrubro === f.slice(9));
    return lista;
  });

  /** Publicadas hace `diasRecientes` días o más (o antes de la ventana), aún abiertas. */
  readonly grupoVigentes = computed(() => {
    const todas = this.filtradas().filter((l) => !this.esReciente(l));
    return {
      total: todas.length,
      visibles: this.modo() === 'top' ? todas.slice(0, this.config.topVigentes) : todas,
    };
  });

  readonly grupoRecientes = computed(() => {
    const todas = this.filtradas().filter((l) => this.esReciente(l));
    return {
      total: todas.length,
      visibles: this.modo() === 'top' ? todas.slice(0, this.config.topRecientes) : todas,
    };
  });

  readonly visibles = computed(() => [
    ...this.grupoVigentes().visibles,
    ...this.grupoRecientes().visibles,
  ]);
  readonly sinDetalle = computed(() => this._licitaciones().filter((l) => !l.detalle).length);
  readonly seleccionada = computed(
    () => this.analizadas().find((l) => l.codigo === this._seleccionado()) ?? null,
  );

  readonly metricas = computed(() => {
    const lista = this.analizadas();
    return {
      total: lista.length,
      relevantes: lista.filter((l) => l.score >= 55).length,
      mejorScore: lista[0]?.score ?? 0,
      conReclamos: lista.filter((l) => l.reclamos > 0).length,
    };
  });

  /** Conteo por subrubro de la empresa activa (solo los que tienen resultados). */
  readonly conteoSubrubros = computed(() => {
    const lista = this.analizadas();
    return this.empresas
      .activa()
      .subrubros.map((id) => ({ id, cantidad: lista.filter((l) => l.subrubro === id).length }))
      .filter((s) => s.cantidad > 0);
  });

  /** 🟢 Barrido: últimos N días por fecha + consulta de vigentes antiguas. */
  async barrer(): Promise<void> {
    if (this._estado() === 'barriendo') return;
    this._estado.set('barriendo');
    this._aviso.set('');
    this._seleccionado.set(null);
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
      this._resumen.set({
        recibidas,
        unicas: unicas.length,
        antiguas,
        activasDisponible,
        vigentes: vigentes.length,
        descartadas: unicas.length - vigentes.length,
        errores,
      });
      this._estado.set('en-vivo');
    } catch (e) {
      this.usarDemo(mensajeDeError(e));
    } finally {
      this._progreso.set({ porcentaje: 100, texto: '' });
    }
  }

  /** 🟢 Pide el detalle por código de las visibles sin detalle (1 llamada c/u; caché 12 h). */
  async cargarDetalles(cantidad: number): Promise<void> {
    if (this._cargandoDetalle()) return;
    this._cargandoDetalle.set(true);
    this._avisoDetalle.set('');
    const visibles = this.visibles();
    const resto = this._licitaciones().filter((l) => !visibles.some((v) => v.codigo === l.codigo));
    const pendientes = [...visibles, ...resto]
      .filter((l) => !l.detalle && l.codigo)
      .slice(0, cantidad);
    let hechos = 0;
    try {
      for (const [i, l] of pendientes.entries()) {
        this._avisoDetalle.set(`Cargando detalle ${i + 1}/${pendientes.length}…`);
        const enCache = this.api.estaEnCache(l.codigo);
        const raw = await this.api.detalle(l.codigo);
        if (raw) {
          this.reemplazar(this.mapeador.conDetalle(l, raw));
          hechos++;
        }
        if (!enCache && i < pendientes.length - 1) await pausa(1200);
      }
      this._avisoDetalle.set('');
    } catch (e) {
      this._avisoDetalle.set(
        e instanceof QuotaExceededError
          ? `Límite de la API (429) tras ${hechos} detalles. Espera unos minutos y reintenta.`
          : mensajeDeError(e),
      );
    } finally {
      this._cargandoDetalle.set(false);
    }
  }

  /** Selecciona una licitación y trae su detalle si falta. */
  async seleccionar(codigo: string): Promise<void> {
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

  private reemplazar(l: Licitacion): void {
    this._licitaciones.update((lista) => lista.map((x) => (x.codigo === l.codigo ? l : x)));
  }

  private esReciente(l: Licitacion): boolean {
    return l.diasPublicada !== null && l.diasPublicada < this.config.diasRecientes;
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
