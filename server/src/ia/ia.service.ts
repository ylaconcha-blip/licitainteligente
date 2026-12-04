import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { AnthropicClient } from './anthropic.client.js';

const ESQUEMA_KEYWORDS = {
  type: 'object',
  properties: {
    keywords: {
      type: 'array',
      items: { type: 'string' },
      description: '15 a 20 términos cortos (1 a 3 palabras), en español, sin repetir.',
    },
  },
  required: ['keywords'],
} as const;

/** Tareas cortas con IA que no son la ficha de bases. */
@Injectable()
export class IaService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly anthropic: AnthropicClient,
  ) {}

  /** Palabras como las que usan los compradores en los títulos de Mercado Público. */
  async sugerirKeywords(descripcion: string, rubro: string): Promise<string[]> {
    const { datos } = await this.anthropic.conHerramienta<{ keywords: string[] }>({
      sistema:
        'Sugieres palabras clave para encontrar licitaciones en Mercado Público (Chile). Usa las palabras que escriben los compradores públicos en los títulos y descripciones de sus compras, no términos de marketing. Evita palabras sueltas demasiado genéricas (servicio, suministro, materiales, adquisición).',
      contenido: [
        {
          type: 'text',
          text: `Empresa: ${descripcion}\nRubro: ${rubro}\nRegistra las palabras clave con registrar_keywords.`,
        },
      ],
      herramienta: {
        name: 'registrar_keywords',
        description: 'Registra las palabras clave sugeridas.',
        input_schema: ESQUEMA_KEYWORDS,
      },
      maxTokens: 600,
      modelo: this.config.modeloRapido,
    });
    const vistas = new Set<string>();
    return datos.keywords
      .map((k) => k.trim())
      .filter((k) => k && !vistas.has(k.toLowerCase()) && vistas.add(k.toLowerCase()));
  }
}
