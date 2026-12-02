import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SettingsStore } from '../core/settings.store';
import {
  FiltroProducto,
  EstadoBaseHistorial,
  EstadoIngesta,
  DatosProveedor,
  ResultadoProducto,
} from '../domain/historial';

/** Cliente del servidor local (NestJS + DuckDB) que guarda el historial de órdenes de compra. */
@Injectable({ providedIn: 'root' })
export class HistorialApi {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(SettingsStore);

  private url(ruta: string): string {
    return `${this.settings.servidorLocal()}/api${ruta}`;
  }

  estado(): Promise<EstadoBaseHistorial> {
    return firstValueFrom(this.http.get<EstadoBaseHistorial>(this.url('/historial/estado')));
  }

  estadoIngesta(): Promise<EstadoIngesta> {
    return firstValueFrom(this.http.get<EstadoIngesta>(this.url('/ingesta')));
  }

  cargarPendientes(): Promise<{ pendientes: string[] }> {
    return firstValueFrom(this.http.post<{ pendientes: string[] }>(this.url('/ingesta'), {}));
  }

  buscarProducto(b: FiltroProducto): Promise<ResultadoProducto> {
    return firstValueFrom(
      this.http.post<ResultadoProducto>(this.url('/historial/productos/buscar'), b),
    );
  }

  proveedor(rut: string): Promise<DatosProveedor> {
    return firstValueFrom(
      this.http.get<DatosProveedor>(this.url(`/historial/proveedores/${encodeURIComponent(rut)}`)),
    );
  }
}
