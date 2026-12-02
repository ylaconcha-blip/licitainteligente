import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONFIG } from '../core/config/app-config';
import { QuotaExceededError, mensajeDeError, pausa } from '../core/http/errors';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { CompraAgilApi } from '../data-access/compra-agil.api';
import { CalculadorCompatibilidad } from '../domain/calculador-compatibilidad';
import {
  AdjudicacionCompraAgil,
  Competidor,
  CompraAgil,
  CompraAgilDetalle,
  PreciosReferencia,
} from '../domain/compra-agil';
import { EmpresasStore } from './empresas.store';

export interface CompraAgilPuntuada extends CompraAgil {
  readonly score: number;
  readonly relevante: boolean;
}

export interface ResultadoHistorial {
  readonly keyword: string;
  readonly encontradas: number;
  readonly nuevas: number;
  readonly enCache: number;
  readonly sinDetalle: number;
  readonly cuotaAgotada: boolean;
}

const MAX_HISTORIAL = 500;

/** Compra Ágil: barrido de abiertas (solo al consultar) e historial local de adjudicaciones. */
@Injectable({ providedIn: 'root' })
export class CompraAgilStore {
  private readonly api = inject(CompraAgilApi);
  private readonly config = inject(APP_CONFIG);
  private readonly storage = inject(StorageService);
  private readonly empresas = inject(EmpresasStore);
  private readonly compatibilidad = inject(CalculadorCompatibilidad);

  // ── Abiertas ──
  private readonly _abiertas = signal<readonly CompraAgil[]>([]);
  private readonly _barriendo = signal(false);
  private readonly _infoBarrido = signal<{
    total: number;
    paginas: number;
    error: string;
    hora: Date | null;
  } | null>(null);
  readonly barriendo = this._barriendo.asReadonly();
  readonly infoBarrido = this._infoBarrido.asReadonly();
  readonly region = signal(this.storage.readText(StorageKeys.regionCompraAgil));
  readonly filtroTexto = signal('');
  readonly soloRelevantes = signal(true);
  readonly topeRevisado = computed(
    () => (this._infoBarrido()?.paginas ?? 0) >= this.config.compraAgilPaginasBarrido,
  );

  readonly puntuadas = computed<readonly CompraAgilPuntuada[]>(() => {
    const empresa = this.empresas.activa();
    const f = this.filtroTexto().trim().toLowerCase();
    return this._abiertas()
      .map((ca) => ({
        ...ca,
        score: this.compatibilidad.compraAgil(ca, empresa, f),
        relevante: this.compatibilidad.coincideKeywords(ca.nombre, empresa),
      }))
      .sort((a, b) => b.score - a.score);
  });

  readonly visibles = computed(() => {
    const f = this.filtroTexto().trim().toLowerCase();
    const lista = this.puntuadas();
    if (f)
      return lista.filter(
        (c) => c.nombre.toLowerCase().includes(f) || c.organismo.toLowerCase().includes(f),
      );
    return this.soloRelevantes() ? lista.filter((c) => c.relevante) : lista;
  });

  readonly totalAbiertas = computed(() => this._abiertas().length);
  readonly totalRelevantes = computed(() => this.puntuadas().filter((c) => c.relevante).length);

  /** Barre solo si no hay un barrido reciente (o si se fuerza). */
  async barrerSiCorresponde(forzar = false): Promise<void> {
    const hora = this._infoBarrido()?.hora;
    const vigente =
      hora && Date.now() - hora.getTime() < this.config.compraAgilReutilizarMin * 60_000;
    if (!forzar && vigente && !this._infoBarrido()?.error) return;
    await this.barrer();
  }

  cambiarRegion(region: string): void {
    this.region.set(region);
    this.storage.writeText(StorageKeys.regionCompraAgil, region);
    void this.barrer();
  }

  private async barrer(): Promise<void> {
    if (this._barriendo()) return;
    this._barriendo.set(true);
    const hasta = new Date();
    const desde = new Date();
    desde.setDate(desde.getDate() - 3);
    const todos: CompraAgil[] = [];
    let total = 0;
    let paginas = 0;
    let error = '';
    try {
      for (let p = 1; p <= this.config.compraAgilPaginasBarrido; p++) {
        if (p > 1) await pausa(600);
        const pagina = await this.api.buscar({
          estado: 'publicada',
          region: this.region(),
          publicadoDesde: desde,
          publicadoHasta: hasta,
          pagina: p,
        });
        todos.push(...pagina.items);
        total = pagina.total;
        paginas = p;
        if (p >= pagina.totalPaginas) break;
      }
    } catch (e) {
      error = mensajeDeError(e);
    }
    const ahora = Date.now();
    const vistos = new Set<string>();
    this._abiertas.set(
      todos.filter((ca) => {
        if (!ca.codigo || vistos.has(ca.codigo)) return false;
        vistos.add(ca.codigo);
        const cierre = ca.fechaCierre ? new Date(ca.fechaCierre).getTime() : 0;
        return !cierre || cierre > ahora;
      }),
    );
    this._infoBarrido.set({ total, paginas, error, hora: error ? null : new Date() });
    this._barriendo.set(false);
  }

  detalle(codigo: string): Promise<CompraAgilDetalle | null> {
    return this.api.detalle(codigo);
  }

  // ── Historial de adjudicaciones ──
  private readonly _historial = signal<readonly AdjudicacionCompraAgil[]>(
    this.storage.read<AdjudicacionCompraAgil[]>(StorageKeys.historialCompraAgil, []),
  );
  private readonly _buscandoHistorial = signal('');
  readonly historial = this._historial.asReadonly();
  readonly progresoHistorial = this._buscandoHistorial.asReadonly();
  readonly keywordsHistorial = computed(() => [
    ...new Set(this._historial().flatMap((a) => a.keywords)),
  ]);
  readonly proveedoresGanadores = computed(
    () =>
      new Set(
        this._historial()
          .filter((a) => a.ganador)
          .map((a) => a.rutGanador || a.ganador),
      ).size,
  );

  /** 🟢 Busca adjudicadas por keyword y guarda el detalle de las nuevas (máx. `maxDetalles`). */
  async buscarHistorial(
    keyword: string,
    dias: number,
    region: string,
    maxDetalles: number,
  ): Promise<ResultadoHistorial> {
    const hasta = new Date();
    const desde = new Date();
    desde.setDate(desde.getDate() - dias);
    this._buscandoHistorial.set('Buscando adjudicaciones…');
    try {
      const pagina = await this.api.buscar({
        q: keyword,
        estado: 'proveedor_seleccionado',
        publicadoDesde: desde,
        publicadoHasta: hasta,
        region,
      });
      let nuevas = 0;
      let enCache = 0;
      let sinDetalle = 0;
      let cuotaAgotada = false;
      const historial = new Map(this._historial().map((a) => [a.codigo, a]));

      for (const ca of pagina.items) {
        const previa = historial.get(ca.codigo);
        if (previa) {
          if (!previa.keywords.includes(keyword))
            historial.set(ca.codigo, { ...previa, keywords: [...previa.keywords, keyword] });
          enCache++;
          continue;
        }
        if (nuevas >= maxDetalles || cuotaAgotada) {
          sinDetalle++;
          continue;
        }
        this._buscandoHistorial.set(
          `Detalle ${nuevas + 1}/${Math.min(maxDetalles, pagina.items.length - enCache)} · ${ca.codigo}`,
        );
        await pausa(350);
        try {
          const det = await this.api.detalle(ca.codigo);
          if (!det) {
            sinDetalle++;
            continue;
          }
          historial.set(ca.codigo, this.adjudicacion(ca, det, keyword));
          nuevas++;
        } catch (e) {
          if (!(e instanceof QuotaExceededError)) throw e;
          cuotaAgotada = true;
          sinDetalle++;
        }
      }
      this._historial.set([...historial.values()].slice(-MAX_HISTORIAL));
      this.storage.write(StorageKeys.historialCompraAgil, this._historial());
      return {
        keyword,
        encontradas: pagina.items.length,
        nuevas,
        enCache,
        sinDetalle,
        cuotaAgotada,
      };
    } finally {
      this._buscandoHistorial.set('');
    }
  }

  delKeyword(keyword: string): readonly AdjudicacionCompraAgil[] {
    return keyword
      ? this._historial().filter((a) => a.keywords.includes(keyword))
      : this._historial();
  }

  /** 🟡 Ranking de ganadores sobre el historial guardado. */
  competidores(keyword: string): readonly Competidor[] {
    const grupos = new Map<string, { c: Competidor; orgs: Set<string> }>();
    for (const a of this.delKeyword(keyword).filter((x) => x.ganador)) {
      const k = a.rutGanador || a.ganador;
      const g = grupos.get(k) ?? {
        c: {
          nombre: a.ganador,
          rut: a.rutGanador,
          adjudicaciones: 0,
          montoTotal: 0,
          esEmt: a.ganadorEsEmt,
          organismos: 0,
        },
        orgs: new Set<string>(),
      };
      g.orgs.add(a.organismo);
      g.c = {
        ...g.c,
        adjudicaciones: g.c.adjudicaciones + 1,
        montoTotal: g.c.montoTotal + a.montoGanador,
        organismos: g.orgs.size,
      };
      grupos.set(k, g);
    }
    return [...grupos.values()].map((g) => g.c).sort((a, b) => b.adjudicaciones - a.adjudicaciones);
  }

  /** 🟡 Estadística de precios adjudicados sobre el historial guardado. */
  precios(keyword: string): PreciosReferencia | null {
    const datos = this.delKeyword(keyword).filter((a) => a.montoGanador > 0);
    if (!datos.length) return null;
    const m = datos.map((a) => a.montoGanador).sort((a, b) => a - b);
    const promedio = (xs: number[]): number | null =>
      xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
    const ratios = datos
      .filter((a) => a.montoDisponible > 0)
      .map((a) => a.montoGanador / a.montoDisponible);
    const oferentes = datos.filter((a) => a.oferentes > 0).map((a) => a.oferentes);
    const dispersiones = datos
      .map((a) => a.cotizaciones.map((c) => c.monto).filter((x) => x > 0))
      .filter((c) => c.length > 1)
      .map((c) => Math.max(...c) / Math.min(...c));
    const conteo = new Map<string, number>();
    for (const a of datos)
      for (const p of a.productos) {
        const k = p.nombre.trim().toLowerCase();
        if (k) conteo.set(k, (conteo.get(k) ?? 0) + 1);
      }
    return {
      muestras: datos.length,
      minimo: m[0]!,
      mediana: m[Math.floor(m.length / 2)]!,
      promedio: promedio(m)!,
      maximo: m[m.length - 1]!,
      adjudicadoSobrePresupuesto: promedio(ratios),
      oferentesPromedio: promedio(oferentes),
      dispersion: promedio(dispersiones),
      topProductos: [...conteo.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([nombre, veces]) => ({ nombre, veces })),
    };
  }

  exportarCsv(): string {
    const cols: (keyof AdjudicacionCompraAgil)[] = [
      'codigo',
      'nombre',
      'organismo',
      'region',
      'montoDisponible',
      'oferentes',
      'ganador',
      'rutGanador',
      'ganadorEsEmt',
      'montoGanador',
      'fecha',
    ];
    const q = (v: unknown): string => `"${String(v ?? '').replace(/"/g, '""')}"`;
    return [
      cols.join(','),
      ...this._historial().map((a) => cols.map((c) => q(a[c])).join(',')),
    ].join('\n');
  }

  borrarHistorial(): void {
    this._historial.set([]);
    this.storage.remove(StorageKeys.historialCompraAgil);
  }

  private adjudicacion(
    ca: CompraAgil,
    det: CompraAgilDetalle,
    keyword: string,
  ): AdjudicacionCompraAgil {
    const ganador =
      det.cotizaciones.find((c) => c.ganadora) ??
      (det.cotizaciones.length === 1 ? det.cotizaciones[0] : undefined);
    return {
      codigo: ca.codigo,
      nombre: ca.nombre,
      keywords: [keyword],
      organismo: ca.organismo || det.organismo,
      region: ca.region,
      montoDisponible: det.montoDisponible || ca.montoDisponible,
      oferentes: det.cotizaciones.length,
      ganador: ganador?.razonSocial ?? '',
      rutGanador: ganador?.rut ?? '',
      ganadorEsEmt: ganador?.esEmt ?? false,
      montoGanador: ganador?.monto ?? 0,
      fecha: ca.fechaPublicacion.slice(0, 10),
      productos: det.productos,
      cotizaciones: det.cotizaciones,
    };
  }
}
