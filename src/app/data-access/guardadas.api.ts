import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { SettingsStore } from '../core/settings.store';
import { Guardada } from '../domain/guardada';

/** Guardadas en el servidor local. Responde la lista unida (gana el cambio más reciente). */
@Injectable({ providedIn: 'root' })
export class GuardadasApi {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(SettingsStore);

  sincronizar(items: readonly Guardada[]): Promise<Guardada[]> {
    return firstValueFrom(
      this.http
        .put<Guardada[]>(`${this.settings.servidorLocal()}/api/guardadas`, { items })
        .pipe(timeout(8000)),
    );
  }
}
