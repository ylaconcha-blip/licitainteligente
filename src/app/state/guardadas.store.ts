import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONFIG } from '../core/config/app-config';
import { mensajeDeError, pausa, QuotaExceededError } from '../core/http/errors';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { CompraAgilApi } from '../data-access/compra-agil.api';
import { GuardadasApi } from '../data-access/guardadas.api';
import { MercadoPublicoApi } from '../data-access/mercado-publico.api';
import { CompraAgil } from '../domain/compra-agil';
import {
  EstadoGuardada,
  Guardada,
  TipoGuardada,
  diasHasta,
  fusionarGuardadas,
  guardadaDesdeCompraAgil,
  guardadaDesdeLicitacion,
  idGuardada,
  urgencia,
} from '../domain/guardada';
import { Licitacion } from '../domain/licitacion';
import { EmpresasStore } from './empresas.store';

/** `navegador`: aún no se habla con el servidor o no responde; se guarda igual en el navegador. */
export type EstadoSincronizacion = 'sincronizando' | 'sincronizado' | 'navegador';
export type FiltroGuardadas = 'pendientes' | 'todas';

/**
 * Licitaciones y Compras Ágiles guardadas para revisar después.
 * Se guardan siempre en el navegador y, si el servidor local responde, también ahí.
 */
@Injectable({ providedIn: 'root' })
export class GuardadasStore {
  private readonly storage = inject(StorageService);
  private readonly api = inject(GuardadasApi);
  private readonly mp = inject(MercadoPublicoApi);
  private readonly compraAgil = inject(CompraAgilApi);
  private readonly empresas = inject(EmpresasStore);
  private readonly config = inject(APP_CONFIG);

  private readonly _lista = signal<readonly Guardada[]>(
    this.storage.read<Guardada[]>(StorageKeys.guardadas, []),
  );
  private readonly _sincronizacion = signal<EstadoSincronizacion>('navegador');
  private readonly _revisando = signal(false);
  private readonly _avisoRevision = signal('');
  private readonly _ahora = signal(new Date());
  private enCurso: Promise<void> | null = null;
  private sincronizarDeNuevo = false;

  readonly filtro = signal<FiltroGuardadas>('pendientes');
  readonly sincronizacion = this._sincronizacion.asReadonly();
  readonly revisando = this._revisando.asReadonly();
  readonly avisoRevision = this._avisoRevision.asReadonly();
  readonly ahora = this._ahora.asReadonly();

  private readonly vigentes = computed(() => this._lista().filter((g) => !g.eliminada));

  /** Pendientes: no descartadas ni ofertadas, y con cierre por venir. */
  readonly pendientes = computed(() =>
    this.vigentes().filter(
      (g) =>
        g.estado !== 'descartada' &&
        g.estado !== 'ofertada' &&
        urgencia(g, this._ahora()) !== 'cerrada',
    ),
  );

  /** Ordenadas por cierre: la más urgente arriba; cerradas y sin fecha al final. */
  readonly visibles = computed(() => {
    const ahora = this._ahora();
    const lista = this.filtro() === 'pendientes' ? this.pendientes() : this.vigentes();
    const clave = (g: Guardada) => {
      const d = diasHasta(g.fechaCierre, ahora);
      return d === null ? Number.MAX_VALUE : d < 0 ? Number.MAX_VALUE / 2 - d : d;
    };
    return [...lista].sort((a, b) => clave(a) - clave(b));
  });

  readonly proxima = computed(() => {
    const ahora = this._ahora();
    return (
      this.pendientes()
        .map((g) => ({ g, dias: diasHasta(g.fechaCierre, ahora) }))
        .filter((x): x is { g: Guardada; dias: number } => x.dias !== null)
        .sort((a, b) => a.dias - b.dias)[0] ?? null
    );
  });

  private readonly ids = computed(() => new Set(this.vigentes().map((g) => g.id)));

  constructor() {
    void this.sincronizar();
  }

  esGuardada(tipo: TipoGuardada, codigo: string): boolean {
    return this.ids().has(idGuardada(tipo, codigo));
  }

  alternarLicitacion(l: Licitacion): void {
    this.alternar(guardadaDesdeLicitacion(l, this.empresas.activa(), new Date()));
  }

  alternarCompraAgil(ca: CompraAgil): void {
    this.alternar(guardadaDesdeCompraAgil(ca, this.empresas.activa(), new Date()));
  }

  cambiarEstado(id: string, estado: EstadoGuardada): void {
    this.modificar(id, (g) => ({ ...g, estado }));
  }

  cambiarNota(id: string, nota: string): void {
    this.modificar(id, (g) => (g.nota === nota ? g : { ...g, nota }));
  }

  quitar(id: string): void {
    this.modificar(id, (g) => ({ ...g, eliminada: true }));
  }

  /** Recalcula el semáforo con la hora actual. */
  refrescarHora(): void {
    this._ahora.set(new Date());
  }

  /**
   * Envía la lista al servidor y adopta la lista unida que responde.
   * Si ya hay una sincronización en curso, se repite al terminar y se espera la misma.
   */
  sincronizar(): Promise<void> {
    if (!this.config.conServidor) return Promise.resolve();
    if (this.enCurso) {
      this.sincronizarDeNuevo = true;
      return this.enCurso;
    }
    this.enCurso = this.ejecutarSincronizacion().finally(() => (this.enCurso = null));
    return this.enCurso;
  }

  private async ejecutarSincronizacion(): Promise<void> {
    this._sincronizacion.set('sincronizando');
    try {
      do {
        this.sincronizarDeNuevo = false;
        const respuesta = await this.api.sincronizar(this._lista());
        this.establecer(fusionarGuardadas(respuesta, this._lista()));
      } while (this.sincronizarDeNuevo);
      this._sincronizacion.set('sincronizado');
    } catch {
      this._sincronizacion.set('navegador');
    }
  }

  /**
   * 🟢 Vuelve a consultar Mercado Público por cada pendiente y anota los cambios de fecha o estado.
   * Las licitaciones necesitan el ticket MP; las Compras Ágiles usan el proxy.
   */
  async revisarCambios(): Promise<void> {
    if (this._revisando()) return;
    this._revisando.set(true);
    this._avisoRevision.set('');
    let revisadas = 0;
    let conCambios = 0;
    try {
      const lista = this.pendientes();
      for (const [i, g] of lista.entries()) {
        this._avisoRevision.set(`Revisando ${i + 1}/${lista.length}…`);
        const actual =
          g.tipo === 'licitacion' ? await this.leerLicitacion(g) : await this.leerCompraAgil(g);
        revisadas++;
        if (actual) {
          const cambios = this.compararCon(g, actual);
          if (cambios.length) conCambios++;
          this.modificar(g.id, (x) => ({
            ...x,
            ...actual,
            cambios: [...cambios, ...x.cambios].slice(0, 20),
          }));
        }
        if (i < lista.length - 1) await pausa(this.config.pausaDetalleMs);
      }
      this._avisoRevision.set(
        `${revisadas} revisadas · ${conCambios ? `${conCambios} con cambios` : 'sin cambios'}`,
      );
    } catch (e) {
      this._avisoRevision.set(
        e instanceof QuotaExceededError
          ? `Límite de la API (429) tras ${revisadas}. Reintenta en unos minutos.`
          : mensajeDeError(e),
      );
    } finally {
      this._revisando.set(false);
      this._ahora.set(new Date());
    }
  }

  private async leerLicitacion(
    g: Guardada,
  ): Promise<Pick<Guardada, 'fechaCierre' | 'fechaPreguntas' | 'estadoMp'> | null> {
    const d = await this.mp.detalle(g.codigo, true);
    if (!d) return null;
    return {
      fechaCierre: d.Fechas?.FechaCierre || d.FechaCierre || g.fechaCierre,
      fechaPreguntas: d.Fechas?.FechaFinal || g.fechaPreguntas,
      estadoMp: d.Estado || g.estadoMp,
    };
  }

  private async leerCompraAgil(
    g: Guardada,
  ): Promise<Pick<Guardada, 'fechaCierre' | 'fechaPreguntas' | 'estadoMp'> | null> {
    const d = await this.compraAgil.detalle(g.codigo);
    if (!d) return null;
    return {
      fechaCierre: d.fechaCierre || g.fechaCierre,
      fechaPreguntas: '',
      estadoMp: g.estadoMp,
    };
  }

  private compararCon(
    g: Guardada,
    a: Pick<Guardada, 'fechaCierre' | 'fechaPreguntas' | 'estadoMp'>,
  ): string[] {
    const hoy = new Date().toLocaleDateString('es-CL');
    const fecha = (f: string) =>
      Number.isNaN(Date.parse(f)) ? f || '—' : new Date(f).toLocaleString('es-CL');
    const distinta = (x: string, y: string) => Date.parse(x) !== Date.parse(y) && x !== y;
    const cambios: string[] = [];
    if (g.fechaCierre && distinta(g.fechaCierre, a.fechaCierre)) {
      cambios.push(`${hoy}: cierre ${fecha(g.fechaCierre)} → ${fecha(a.fechaCierre)}`);
    }
    if (g.fechaPreguntas && distinta(g.fechaPreguntas, a.fechaPreguntas)) {
      cambios.push(`${hoy}: preguntas ${fecha(g.fechaPreguntas)} → ${fecha(a.fechaPreguntas)}`);
    }
    if (g.estadoMp && a.estadoMp !== g.estadoMp) {
      cambios.push(`${hoy}: estado ${g.estadoMp} → ${a.estadoMp}`);
    }
    return cambios;
  }

  private alternar(nueva: Guardada): void {
    const existente = this._lista().find((g) => g.id === nueva.id);
    if (existente && !existente.eliminada) {
      this.quitar(nueva.id);
      return;
    }
    this.establecer([...this._lista().filter((g) => g.id !== nueva.id), nueva]);
    void this.sincronizar();
  }

  private modificar(id: string, cambio: (g: Guardada) => Guardada): void {
    let cambiada = false;
    const lista = this._lista().map((g) => {
      if (g.id !== id) return g;
      const nueva = cambio(g);
      if (nueva === g) return g;
      cambiada = true;
      return { ...nueva, actualizadoEn: new Date().toISOString() };
    });
    if (!cambiada) return;
    this.establecer(lista);
    void this.sincronizar();
  }

  private establecer(lista: readonly Guardada[]): void {
    this._lista.set(lista);
    this.storage.write(StorageKeys.guardadas, lista);
  }
}
