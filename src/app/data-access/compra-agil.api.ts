import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, firstValueFrom, retry, throwError, timer } from 'rxjs';
import { QuotaExceededError } from '../core/http/errors';
import { SettingsStore } from '../core/settings.store';
import { CompraAgil, CompraAgilDetalle, Cotizacion, REGIONES } from '../domain/compra-agil';

/* Formas crudas de la API v2 de Compra Ágil (solo campos usados). */
interface CaInstitucionRaw {
  readonly organismo_comprador?: string;
  readonly nombre_institucion?: string;
  readonly nombre_region?: string;
  readonly region?: number;
}
interface CaItemRaw {
  readonly codigo?: string;
  readonly nombre?: string;
  readonly institucion?: CaInstitucionRaw;
  readonly montos?: { readonly monto_disponible_clp?: number };
  readonly fechas?: { readonly fecha_cierre?: string; readonly fecha_publicacion?: string };
  readonly resumen?: { readonly total_ofertas_recibidas?: number };
}
interface CaProveedorRaw {
  readonly razon_social?: string;
  readonly rut_proveedor?: string;
  readonly es_emt?: boolean;
  readonly monto_total?: number;
  readonly valor_neto?: number;
  readonly estado_por_comprador?: string;
  readonly seleccion?: { readonly proveedor_seleccionado?: boolean };
}
interface CaDetalleRaw {
  readonly descripcion?: string;
  readonly institucion?: CaInstitucionRaw;
  readonly presupuesto?: { readonly monto_disponible_clp?: number };
  readonly fechas?: { readonly fecha_cierre?: string };
  readonly entrega?: { readonly plazo_entrega_dias?: number };
  readonly productos_solicitados?: readonly {
    nombre?: string;
    cantidad?: number;
    unidad_medida?: string;
  }[];
  readonly proveedores_cotizando?: readonly CaProveedorRaw[];
}
interface CaRespuesta<T> {
  readonly success?: string;
  readonly payload?: T;
  readonly errors?: readonly { readonly mensaje?: string }[];
}
interface CaPagina {
  readonly items?: readonly CaItemRaw[];
  readonly paginacion?: { readonly total_resultados?: number; readonly total_paginas?: number };
}

export interface PaginaCompraAgil {
  readonly items: readonly CompraAgil[];
  readonly total: number;
  readonly totalPaginas: number;
}

export interface FiltrosCompraAgil {
  readonly q?: string;
  readonly estado: 'publicada' | 'cerrada' | 'desierta' | 'cancelada' | 'proveedor_seleccionado';
  readonly region?: string;
  readonly publicadoDesde?: Date;
  readonly publicadoHasta?: Date;
  readonly pagina?: number;
}

const ERRORES_PASARELA = [502, 503, 504];

/** 🟢 Cliente de la API v2 de Compra Ágil, vía proxy (la API no permite CORS). */
@Injectable({ providedIn: 'root' })
export class CompraAgilApi {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(SettingsStore);

  async buscar(f: FiltrosCompraAgil): Promise<PaginaCompraAgil> {
    let params = new HttpParams()
      .set('estado', f.estado)
      .set('tamano_pagina', 50)
      .set('numero_pagina', f.pagina ?? 1);
    if (f.q) params = params.set('q', f.q);
    if (f.region) params = params.set('region', f.region);
    if (f.publicadoDesde) params = params.set('publicado_desde', this.iso(f.publicadoDesde));
    if (f.publicadoHasta) params = params.set('publicado_hasta', this.iso(f.publicadoHasta));

    const res = await firstValueFrom(
      this.http
        .get<CaRespuesta<CaPagina>>(`${this.settings.proxyCompraAgil()}/compra-agil`, { params })
        .pipe(
          retry({
            count: 1,
            delay: (e: unknown) =>
              e instanceof HttpErrorResponse && ERRORES_PASARELA.includes(e.status)
                ? timer(2000)
                : throwError(() => e),
          }),
          catchError((e: unknown) => throwError(() => this.traducir(e))),
        ),
    );
    if (res.success === 'NOK')
      throw new Error(res.errors?.[0]?.mensaje ?? 'Error de la API de Compra Ágil');
    return {
      items: (res.payload?.items ?? []).map((i) => this.item(i)),
      total: res.payload?.paginacion?.total_resultados ?? 0,
      totalPaginas: res.payload?.paginacion?.total_paginas ?? 1,
    };
  }

  /** Detalle con productos y cotizaciones. Devuelve null si no se pudo obtener. */
  async detalle(codigo: string): Promise<CompraAgilDetalle | null> {
    try {
      const params = new HttpParams().set('codigo', codigo);
      const res = await firstValueFrom(
        this.http.get<CaRespuesta<CaDetalleRaw>>(
          `${this.settings.proxyCompraAgil()}/compra-agil-detalle`,
          { params },
        ),
      );
      return res.payload ? this.detalleDesde(res.payload) : null;
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 429)
        throw new QuotaExceededError('Compra Ágil');
      return null;
    }
  }

  private traducir(e: unknown): unknown {
    if (!(e instanceof HttpErrorResponse)) return e;
    if (e.status === 429) return new QuotaExceededError('Compra Ágil');
    if (e.status === 401 || e.status === 403)
      return new Error(`Ticket inválido o sin permiso (${e.status}). Revisa MP_TICKET en Netlify.`);
    if (e.status === 404) return new Error('El proxy no responde (404). Revisa la URL del proxy.');
    if (ERRORES_PASARELA.includes(e.status)) {
      const cuerpo = typeof e.error === 'string' ? e.error.slice(0, 200) : '';
      return new Error(
        `El proxy o la API respondió ${e.status} tras 2 intentos.${cuerpo ? ' Respuesta: ' + cuerpo : ''}`,
      );
    }
    return e;
  }

  private item(i: CaItemRaw): CompraAgil {
    return {
      codigo: i.codigo ?? '',
      nombre: i.nombre ?? '',
      organismo: i.institucion?.organismo_comprador || i.institucion?.nombre_institucion || '',
      region:
        i.institucion?.nombre_region ||
        (i.institucion?.region ? (REGIONES[i.institucion.region] ?? '') : ''),
      montoDisponible: i.montos?.monto_disponible_clp ?? 0,
      fechaCierre: i.fechas?.fecha_cierre ?? '',
      fechaPublicacion: i.fechas?.fecha_publicacion ?? '',
      ofertasRecibidas: i.resumen?.total_ofertas_recibidas ?? 0,
    };
  }

  private detalleDesde(d: CaDetalleRaw): CompraAgilDetalle {
    return {
      descripcion: d.descripcion ?? '',
      organismo: d.institucion?.organismo_comprador ?? '',
      montoDisponible: d.presupuesto?.monto_disponible_clp ?? 0,
      fechaCierre: d.fechas?.fecha_cierre ?? '',
      plazoEntregaDias: d.entrega?.plazo_entrega_dias ?? null,
      productos: (d.productos_solicitados ?? []).map((p) => ({
        nombre: p.nombre ?? '',
        cantidad: p.cantidad ?? null,
        unidad: p.unidad_medida ?? '',
      })),
      cotizaciones: (d.proveedores_cotizando ?? []).map((p) => this.cotizacion(p)),
    };
  }

  private cotizacion(p: CaProveedorRaw): Cotizacion {
    return {
      razonSocial: p.razon_social ?? '',
      rut: p.rut_proveedor ?? '',
      esEmt: !!p.es_emt,
      monto: p.monto_total || p.valor_neto || 0,
      ganadora: !!(
        p.seleccion?.proveedor_seleccionado || p.estado_por_comprador === 'SELECCIONADO'
      ),
    };
  }

  private iso(d: Date): string {
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
}
