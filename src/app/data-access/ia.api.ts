import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SettingsStore } from '../core/settings.store';

/** Funciones con IA del servidor local. La clave de Anthropic vive allá. */
@Injectable({ providedIn: 'root' })
export class IaApi {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(SettingsStore);

  async sugerirKeywords(descripcion: string, rubro: string): Promise<string[]> {
    const r = await firstValueFrom(
      this.http.post<{ keywords: string[] }>(`${this.settings.servidorLocal()}/api/ia/keywords`, {
        descripcion,
        rubro,
      }),
    );
    return r.keywords;
  }
}
