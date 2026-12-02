import { Injectable, computed, inject, signal } from '@angular/core';
import { pausa } from '../core/http/errors';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { MercadoPublicoApi } from '../data-access/mercado-publico.api';
import { OcdsApi } from '../data-access/ocds.api';
import { AdjudicacionOcds } from '../domain/adjudicacion-ocds';

const DIAS_MUESTRA = [1, 8, 15, 22];
const MAX_POR_BUSQUEDA = 20;
const MAX_CACHE = 200;

/**
 * Inteligencia histórica (OCDS). Pendiente de revisión con el usuario:
 * muestrea 4 días por mes, por lo que no es exhaustiva.
 */
@Injectable({ providedIn: 'root' })
export class HistoricoOcdsStore {
  private readonly mp = inject(MercadoPublicoApi);
  private readonly ocds = inject(OcdsApi);
  private readonly storage = inject(StorageService);

  private readonly _cache = signal<readonly AdjudicacionOcds[]>(
    this.storage.read<AdjudicacionOcds[]>(StorageKeys.historialOcds, []),
  );
  readonly progreso = signal('');
  readonly cache = this._cache.asReadonly();

  readonly competidores = computed(() => {
    const g = new Map<
      string,
      {
        nombre: string;
        rut: string;
        adjudicaciones: number;
        monto: number;
        organismos: Set<string>;
        ultimas: string[];
      }
    >();
    for (const a of this._cache().filter((x) => x.ganador)) {
      const e = g.get(a.ganador) ?? {
        nombre: a.ganador,
        rut: a.rutGanador,
        adjudicaciones: 0,
        monto: 0,
        organismos: new Set<string>(),
        ultimas: [],
      };
      e.adjudicaciones++;
      e.monto += a.monto;
      e.organismos.add(a.organismo);
      e.ultimas.push(a.titulo);
      g.set(a.ganador, e);
    }
    return [...g.values()]
      .map((e) => ({
        nombre: e.nombre,
        rut: e.rut,
        adjudicaciones: e.adjudicaciones,
        monto: e.monto,
        organismos: e.organismos.size,
        ultimas: e.ultimas.slice(0, 2),
      }))
      .sort((a, b) => b.adjudicaciones - a.adjudicaciones);
  });

  readonly precios = computed(() => {
    const g = new Map<string, { descripcion: string; unidad: string; precios: number[] }>();
    for (const it of this._cache()
      .flatMap((a) => a.items)
      .filter((i) => i.precioUnitario > 0)) {
      const k = it.descripcion.substring(0, 30).toLowerCase().trim();
      const e = g.get(k) ?? { descripcion: it.descripcion, unidad: it.unidad, precios: [] };
      e.precios.push(it.precioUnitario);
      g.set(k, e);
    }
    return [...g.values()].slice(0, 20).map((e) => ({
      descripcion: e.descripcion,
      unidad: e.unidad,
      registros: e.precios.length,
      minimo: Math.min(...e.precios),
      maximo: Math.max(...e.precios),
      promedio: Math.round(e.precios.reduce((s, x) => s + x, 0) / e.precios.length),
    }));
  });

  /** Busca licitaciones adjudicadas con la keyword en el mes indicado y los 2 anteriores, y trae su OCDS. */
  async buscar(
    keywordTexto: string,
    anio: number,
    mes: number,
  ): Promise<readonly AdjudicacionOcds[]> {
    const kws = keywordTexto
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const encontrados = new Map<string, { nombre: string; organismo: string; monto: number }>();
    try {
      this.progreso.set('Buscando licitaciones adjudicadas…');
      for (let m = mes; m >= Math.max(1, mes - 2); m--) {
        const diasMes = new Date(anio, m, 0).getDate();
        for (const dia of DIAS_MUESTRA.filter((d) => d <= diasMes)) {
          await pausa(800);
          try {
            const lista = await this.mp.adjudicadasPorFecha(new Date(anio, m - 1, dia));
            for (const l of lista) {
              const nombre = (l.Nombre ?? '').toLowerCase();
              if (l.CodigoExterno && kws.some((k) => nombre.includes(k))) {
                encontrados.set(l.CodigoExterno, {
                  nombre: l.Nombre ?? '',
                  organismo: l.NombreOrganismo ?? '',
                  monto: Number(l.MontoEstimado ?? 0),
                });
              }
            }
          } catch {
            /* día sin datos: se omite */
          }
        }
      }
      const codigos = [...encontrados.keys()].slice(0, MAX_POR_BUSQUEDA);
      const resultado: AdjudicacionOcds[] = [];
      for (const [i, codigo] of codigos.entries()) {
        this.progreso.set(`Cargando adjudicación ${i + 1}/${codigos.length}…`);
        await pausa(400);
        const adj = await this.ocds.adjudicacion(codigo);
        const base = encontrados.get(codigo)!;
        resultado.push(
          adj ?? {
            codigo,
            titulo: base.nombre,
            organismo: base.organismo,
            ganador: '',
            rutGanador: '',
            monto: base.monto,
            fecha: '',
            oferentes: 0,
            items: [],
          },
        );
      }
      const conDatos = resultado.filter((r) => r.ganador);
      const cache = new Map(this._cache().map((a) => [a.codigo, a]));
      conDatos.forEach((a) => cache.set(a.codigo, a));
      this._cache.set([...cache.values()].slice(-MAX_CACHE));
      this.storage.write(StorageKeys.historialOcds, this._cache());
      return resultado;
    } finally {
      this.progreso.set('');
    }
  }
}
