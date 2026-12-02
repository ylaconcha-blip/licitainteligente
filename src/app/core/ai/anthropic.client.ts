import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { SettingsStore } from '../settings.store';

interface MessagesResponse {
  readonly content?: readonly { readonly text?: string }[];
}

export class AnthropicKeyMissingError extends Error {
  constructor() {
    super('Ingresa tu API key de Anthropic en Ajustes.');
  }
}

/**
 * 🔵 Capa de predicción. Toda llamada a IA pasa por aquí.
 * Deuda conocida: la key vive en el navegador; debe moverse a un backend.
 */
@Injectable({ providedIn: 'root' })
export class AnthropicClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private readonly settings = inject(SettingsStore);

  async completar(prompt: string, maxTokens = 380): Promise<string> {
    const key = this.settings.anthropicKey();
    if (!key) throw new AnthropicKeyMissingError();
    const headers = new HttpHeaders({
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    });
    const body = {
      model: this.config.anthropicModel,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    };
    const res = await firstValueFrom(
      this.http.post<MessagesResponse>(this.config.anthropicUrl, body, { headers }),
    );
    return res.content?.[0]?.text ?? '';
  }
}
