import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

export type BloqueContenido =
  | { type: 'text'; text: string }
  | {
      type: 'document';
      source: { type: 'base64'; media_type: 'application/pdf'; data: string };
      title?: string;
    };

interface RespuestaMensajes {
  readonly content: readonly ({ type: string; name?: string; input?: unknown } & object)[];
  readonly stop_reason: string;
  readonly usage?: { readonly input_tokens: number; readonly output_tokens: number };
}

export interface ResultadoHerramienta<T> {
  readonly datos: T;
  readonly tokensEntrada: number;
  readonly tokensSalida: number;
}

const URL_API = 'https://api.anthropic.com/v1/messages';
/** Leer bases largas puede tardar varios minutos. */
const TIEMPO_MAXIMO_MS = 6 * 60_000;

/** Cliente mínimo de la API de Anthropic. La clave solo vive en el servidor. */
@Injectable()
export class AnthropicClient {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  get configurado(): boolean {
    return Boolean(this.config.anthropicKey);
  }

  /** Obliga al modelo a responder llamando a una herramienta con el esquema dado. */
  async conHerramienta<T>(opciones: {
    sistema: string;
    contenido: BloqueContenido[];
    herramienta: { name: string; description: string; input_schema: object };
    maxTokens: number;
    /** Por defecto, el modelo que lee bases. */
    modelo?: string;
  }): Promise<ResultadoHerramienta<T>> {
    if (!this.configurado) {
      throw new ServiceUnavailableException(
        'Falta la clave de Anthropic en el servidor: agrega ANTHROPIC_API_KEY al archivo server/.env y reinicia.',
      );
    }
    let respuesta: Response;
    try {
      respuesta = await fetch(URL_API, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': this.config.anthropicKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: opciones.modelo ?? this.config.modeloBases,
          max_tokens: opciones.maxTokens,
          system: opciones.sistema,
          tools: [opciones.herramienta],
          tool_choice: { type: 'tool', name: opciones.herramienta.name },
          messages: [{ role: 'user', content: opciones.contenido }],
        }),
        signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
      });
    } catch (e) {
      throw new ServiceUnavailableException(
        (e as Error).name === 'TimeoutError'
          ? 'Anthropic tardó más de 6 minutos. Prueba con menos archivos.'
          : 'No se pudo conectar con Anthropic. Revisa la conexión a internet.',
      );
    }
    if (!respuesta.ok) throw await this.error(respuesta);

    const cuerpo = (await respuesta.json()) as RespuestaMensajes;
    const uso = cuerpo.content.find(
      (b) => b.type === 'tool_use' && b.name === opciones.herramienta.name,
    );
    if (!uso?.input) {
      throw new ServiceUnavailableException(
        'El modelo no devolvió una respuesta válida. Intenta de nuevo.',
      );
    }
    if (cuerpo.stop_reason === 'max_tokens') {
      throw new ServiceUnavailableException(
        'La respuesta quedó incompleta (demasiado larga). Divide los documentos en dos partes.',
      );
    }
    return {
      datos: uso.input as T,
      tokensEntrada: cuerpo.usage?.input_tokens ?? 0,
      tokensSalida: cuerpo.usage?.output_tokens ?? 0,
    };
  }

  private async error(r: Response): Promise<HttpException> {
    let detalle = '';
    try {
      detalle = ((await r.json()) as { error?: { message?: string } }).error?.message ?? '';
    } catch {
      /* cuerpo no JSON */
    }
    const mensaje =
      r.status === 401
        ? 'La clave de Anthropic del servidor no es válida.'
        : r.status === 429
          ? 'Límite de uso de Anthropic alcanzado. Espera un minuto.'
          : r.status === 529 || r.status === 503
            ? 'Anthropic está saturado en este momento. Intenta en unos minutos.'
            : r.status === 413 || /too large|too long|pages/i.test(detalle)
              ? `Los documentos son demasiado grandes para una sola lectura: ${detalle}`
              : `Anthropic respondió ${r.status}: ${detalle}`;
    return new HttpException(mensaje, r.status === 401 ? HttpStatus.BAD_GATEWAY : r.status);
  }
}
