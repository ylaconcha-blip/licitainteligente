import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SettingsStore } from '../core/settings.store';
import { DatosMpBases, Expediente, ResumenExpediente } from '../domain/ficha-bases';

/** Módulo 1 en el servidor local: la clave de Anthropic vive allá, no en el navegador. */
@Injectable({ providedIn: 'root' })
export class BasesApi {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(SettingsStore);

  private url(ruta: string): string {
    return `${this.settings.servidorLocal()}/api/bases${ruta}`;
  }

  estado(): Promise<{ disponible: boolean }> {
    return firstValueFrom(this.http.get<{ disponible: boolean }>(this.url('/estado')));
  }

  analizar(archivos: readonly File[], codigo: string, mp: DatosMpBases): Promise<Expediente> {
    const form = new FormData();
    for (const a of archivos) form.append('archivos', a, a.name);
    if (codigo) form.append('codigo', codigo);
    if (mp.montoEstimado) form.append('montoEstimado', String(mp.montoEstimado));
    if (mp.fechaCierre) form.append('fechaCierre', mp.fechaCierre);
    if (mp.fechaPreguntas) form.append('fechaPreguntas', mp.fechaPreguntas);
    return firstValueFrom(this.http.post<Expediente>(this.url('/ficha'), form));
  }

  expedientes(): Promise<ResumenExpediente[]> {
    return firstValueFrom(this.http.get<ResumenExpediente[]>(this.url('/expedientes')));
  }

  expediente(id: string): Promise<Expediente> {
    return firstValueFrom(
      this.http.get<Expediente>(this.url(`/expedientes/${encodeURIComponent(id)}`)),
    );
  }
}
