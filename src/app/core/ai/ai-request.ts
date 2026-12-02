import { Injectable, inject, signal } from '@angular/core';
import { mensajeDeError } from '../http/errors';
import { AnthropicClient } from './anthropic.client';

/**
 * Estado de una consulta a IA para un componente: cargando, texto o error.
 * Se provee a nivel de componente (`providers: [AiRequest]`) para que cada vista tenga el suyo.
 */
@Injectable()
export class AiRequest {
  private readonly client = inject(AnthropicClient);

  readonly cargando = signal(false);
  readonly texto = signal('');
  readonly error = signal('');

  async ejecutar(prompt: string, maxTokens?: number): Promise<string> {
    this.cargando.set(true);
    this.error.set('');
    this.texto.set('');
    try {
      const t = await this.client.completar(prompt, maxTokens);
      this.texto.set(t);
      return t;
    } catch (e) {
      this.error.set(mensajeDeError(e));
      return '';
    } finally {
      this.cargando.set(false);
    }
  }

  limpiar(): void {
    this.texto.set('');
    this.error.set('');
  }
}
