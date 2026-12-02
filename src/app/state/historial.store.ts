import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { mensajeDeError, pausa } from '../core/http/errors';
import { SettingsStore } from '../core/settings.store';
import { HistorialApi } from '../data-access/historial.api';
import { EstadoBaseHistorial, EstadoIngesta } from '../domain/historial';

export type Conexion = 'verificando' | 'conectado' | 'sin-servidor';

/** Conexión con el servidor local y carga de los zips mensuales. */
@Injectable({ providedIn: 'root' })
export class HistorialStore {
  private readonly api = inject(HistorialApi);
  private readonly settings = inject(SettingsStore);

  private readonly _conexion = signal<Conexion>('verificando');
  private readonly _base = signal<EstadoBaseHistorial | null>(null);
  private readonly _ingesta = signal<EstadoIngesta | null>(null);
  private readonly _error = signal('');

  readonly conexion = this._conexion.asReadonly();
  readonly base = this._base.asReadonly();
  readonly ingesta = this._ingesta.asReadonly();
  readonly error = this._error.asReadonly();
  readonly urlServidor = computed(() => this.settings.servidorLocal() || location.origin);
  readonly pendientes = computed(() => this._ingesta()?.zips.filter((z) => !z.cargado) ?? []);
  readonly tieneDatos = computed(() => (this._base()?.meses.length ?? 0) > 0);

  async verificar(): Promise<void> {
    this._conexion.set('verificando');
    this._error.set('');
    try {
      const [base, ingesta] = await Promise.all([this.api.estado(), this.api.estadoIngesta()]);
      this._base.set(base);
      this._ingesta.set(ingesta);
      this._conexion.set('conectado');
      if (ingesta.enCurso) void this.seguirCarga();
    } catch (e) {
      this._conexion.set('sin-servidor');
      if (!(e instanceof HttpErrorResponse && e.status === 0)) this._error.set(mensajeDeError(e));
    }
  }

  async cargarPendientes(): Promise<void> {
    this._error.set('');
    try {
      await this.api.cargarPendientes();
      await this.seguirCarga();
    } catch (e) {
      this._error.set(mensajeDeError(e));
    }
  }

  /** Consulta el avance cada 3 s mientras haya una carga en curso. */
  private async seguirCarga(): Promise<void> {
    let ingesta = await this.api.estadoIngesta();
    this._ingesta.set(ingesta);
    while (ingesta.enCurso) {
      await pausa(3000);
      ingesta = await this.api.estadoIngesta();
      this._ingesta.set(ingesta);
    }
    if (ingesta.ultimoError) this._error.set(ingesta.ultimoError);
    this._base.set(await this.api.estado());
  }
}
