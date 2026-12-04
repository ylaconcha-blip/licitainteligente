import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { mensajeDeError } from '../core/http/errors';
import { BasesApi } from '../data-access/bases.api';
import { MercadoPublicoApi } from '../data-access/mercado-publico.api';
import { DatosMpBases, Expediente, ResumenExpediente } from '../domain/ficha-bases';

export type EstadoServidorBases = 'verificando' | 'listo' | 'sin-clave' | 'sin-servidor';

const EXTENSIONES = ['.pdf', '.xlsx'];
const MAX_ARCHIVOS = 8;
const MAX_MB_TOTAL = 22;

/** Pantalla Bases: archivos elegidos, análisis en el servidor y expedientes guardados. */
@Injectable({ providedIn: 'root' })
export class BasesStore {
  private readonly api = inject(BasesApi);
  private readonly mp = inject(MercadoPublicoApi);

  private readonly _servidor = signal<EstadoServidorBases>('verificando');
  private readonly _archivos = signal<readonly File[]>([]);
  private readonly _analizando = signal(false);
  private readonly _error = signal('');
  private readonly _expediente = signal<Expediente | null>(null);
  private readonly _lista = signal<readonly ResumenExpediente[]>([]);

  readonly codigo = signal('');
  readonly servidor = this._servidor.asReadonly();
  readonly archivos = this._archivos.asReadonly();
  readonly analizando = this._analizando.asReadonly();
  readonly error = this._error.asReadonly();
  readonly expediente = this._expediente.asReadonly();
  readonly lista = this._lista.asReadonly();
  readonly megas = computed(() => this._archivos().reduce((s, a) => s + a.size, 0) / 1024 / 1024);
  readonly puedeAnalizar = computed(
    () =>
      this._servidor() === 'listo' &&
      this._archivos().length > 0 &&
      this.megas() <= MAX_MB_TOTAL &&
      !this._analizando(),
  );

  async verificar(): Promise<void> {
    this._servidor.set('verificando');
    try {
      const { disponible } = await this.api.estado();
      this._servidor.set(disponible ? 'listo' : 'sin-clave');
      this._lista.set(await this.api.expedientes());
    } catch {
      this._servidor.set('sin-servidor');
    }
  }

  agregar(archivos: readonly File[]): void {
    this._error.set('');
    const validos = archivos.filter((a) =>
      EXTENSIONES.some((e) => a.name.toLowerCase().endsWith(e)),
    );
    if (validos.length < archivos.length) {
      this._error.set('Solo se leen PDF y Excel (.xlsx). Guarda los Word y .xls como PDF o .xlsx.');
    }
    const nombres = new Set(this._archivos().map((a) => a.name));
    const lista = [...this._archivos(), ...validos.filter((a) => !nombres.has(a.name))];
    if (lista.length > MAX_ARCHIVOS)
      this._error.set(`Máximo ${MAX_ARCHIVOS} archivos por análisis.`);
    this._archivos.set(lista.slice(0, MAX_ARCHIVOS));
    if (this.megas() > MAX_MB_TOTAL) {
      this._error.set(`Los archivos suman más de ${MAX_MB_TOTAL} MB.`);
    }
  }

  quitar(nombre: string): void {
    this._archivos.update((l) => l.filter((a) => a.name !== nombre));
  }

  async analizar(): Promise<void> {
    if (!this.puedeAnalizar()) return;
    this._analizando.set(true);
    this._error.set('');
    try {
      const codigo = this.codigo().trim();
      const expediente = await this.api.analizar(
        this._archivos(),
        codigo,
        await this.datosMercadoPublico(codigo),
      );
      this._expediente.set(expediente);
      this._archivos.set([]);
      this._lista.set(await this.api.expedientes());
    } catch (e) {
      this._error.set(
        e instanceof HttpErrorResponse && e.status === 0
          ? 'El servidor local no responde.'
          : mensajeDeError(e),
      );
    } finally {
      this._analizando.set(false);
    }
  }

  async abrir(id: string): Promise<void> {
    this._error.set('');
    try {
      this._expediente.set(await this.api.expediente(id));
    } catch (e) {
      this._error.set(mensajeDeError(e));
    }
  }

  cerrar(): void {
    this._expediente.set(null);
  }

  /** 🟢 Monto y fechas de la ficha de MP, para contrastar con las bases. Si falla, se sigue sin ellos. */
  private async datosMercadoPublico(codigo: string): Promise<DatosMpBases> {
    if (!codigo) return {};
    try {
      const d = await this.mp.detalle(codigo);
      if (!d) return {};
      const monto = Number(d.MontoEstimado);
      return {
        montoEstimado: monto > 0 ? monto : undefined,
        fechaCierre: d.Fechas?.FechaCierre || d.FechaCierre || undefined,
        fechaPreguntas: d.Fechas?.FechaFinal || undefined,
      };
    } catch {
      return {};
    }
  }
}
