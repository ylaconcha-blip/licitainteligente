import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, firstValueFrom, retry, throwError, timer } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config';
import { QuotaExceededError } from '../core/http/errors';
import { SettingsStore } from '../core/settings.store';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { MpLicitacionRaw, MpListadoResponse } from '../domain/mp-raw';

export class TicketMissingError extends Error {
  constructor() {
    super('Configura tu ticket de Mercado Público en Ajustes para ver datos reales.');
  }
}

interface EntradaCache {
  readonly t: number;
  readonly d: MpLicitacionRaw;
}

const MAX_CACHE = 250;

/** 🟢 Cliente de la API de Licitaciones de Mercado Público. */
@Injectable({ providedIn: 'root' })
export class MercadoPublicoApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private readonly settings = inject(SettingsStore);
  private readonly storage = inject(StorageService);

  /** Licitaciones que aparecen en el listado de una fecha. */
  porFecha(fecha: Date): Promise<readonly MpLicitacionRaw[]> {
    return this.listado({ fecha: this.formatoFecha(fecha) });
  }

  /** Todas las licitaciones publicadas y vigentes (incluye las de cierre amplio). */
  activas(): Promise<readonly MpLicitacionRaw[]> {
    return this.listado({ estado: 'activas' });
  }

  /** Licitaciones adjudicadas en una fecha (para el historial). */
  adjudicadasPorFecha(fecha: Date): Promise<readonly MpLicitacionRaw[]> {
    return this.listado({ fecha: this.formatoFecha(fecha), estado: 'adjudicada' });
  }

  /** Detalle por código, con caché local para no gastar cuota. */
  async detalle(codigo: string): Promise<MpLicitacionRaw | null> {
    const cache = this.storage.read<Record<string, EntradaCache>>(StorageKeys.cacheDetalle, {});
    const hit = cache[codigo];
    if (hit && Date.now() - hit.t < this.config.cacheDetalleHoras * 3600_000) return hit.d;

    const lista = await this.listado({ codigo });
    const det = lista[0] ?? null;
    if (det) this.guardarEnCache(codigo, det);
    return det;
  }

  estaEnCache(codigo: string): boolean {
    const cache = this.storage.read<Record<string, EntradaCache>>(StorageKeys.cacheDetalle, {});
    const hit = cache[codigo];
    return !!hit && Date.now() - hit.t < this.config.cacheDetalleHoras * 3600_000;
  }

  private async listado(params: Record<string, string>): Promise<readonly MpLicitacionRaw[]> {
    const ticket = this.settings.ticketMp();
    if (!ticket) throw new TicketMissingError();
    const httpParams = new HttpParams({ fromObject: { ...params, ticket } });
    const res = await firstValueFrom(
      this.conReintentos(
        this.http.get<MpListadoResponse>(this.config.mercadoPublicoUrl, { params: httpParams }),
      ),
    );
    return res.Listado ?? [];
  }

  /** Reintenta hasta 2 veces ante 429 con espera creciente; luego lanza QuotaExceededError. */
  private conReintentos<T>(obs: Observable<T>): Observable<T> {
    return obs.pipe(
      retry({
        count: 2,
        delay: (err: unknown, intento: number) =>
          err instanceof HttpErrorResponse && err.status === 429
            ? timer(intento * 2500)
            : throwError(() => err),
      }),
      catchError((e: unknown) =>
        throwError(() =>
          e instanceof HttpErrorResponse && e.status === 429
            ? new QuotaExceededError('Mercado Público')
            : e,
        ),
      ),
    );
  }

  private guardarEnCache(codigo: string, d: MpLicitacionRaw): void {
    const cache = this.storage.read<Record<string, EntradaCache>>(StorageKeys.cacheDetalle, {});
    cache[codigo] = { t: Date.now(), d };
    const claves = Object.keys(cache);
    if (claves.length > MAX_CACHE) {
      claves
        .sort((a, b) => (cache[a]?.t ?? 0) - (cache[b]?.t ?? 0))
        .slice(0, claves.length - MAX_CACHE)
        .forEach((k) => delete cache[k]);
    }
    if (!this.storage.write(StorageKeys.cacheDetalle, cache))
      this.storage.remove(StorageKeys.cacheDetalle);
  }

  private formatoFecha(d: Date): string {
    return (
      String(d.getDate()).padStart(2, '0') +
      String(d.getMonth() + 1).padStart(2, '0') +
      d.getFullYear()
    );
  }
}
