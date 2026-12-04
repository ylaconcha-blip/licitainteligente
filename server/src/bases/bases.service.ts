import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { AnthropicClient, type BloqueContenido } from '../ia/anthropic.client.js';
import { ESQUEMA_FICHA, type Ficha, type Verificacion } from './ficha.js';
import { LectorDocumentos, type ArchivoSubido, type Documento } from './lector-documentos.js';
import {
  techoNeto,
  validarFicha,
  verificarFicha,
  type DatosMercadoPublico,
  type Validacion,
} from './validador-ficha.js';

/** Resultado del Módulo 1, guardado por licitación. */
export interface Expediente {
  readonly id: string;
  readonly codigo: string;
  readonly creado: string;
  readonly modelo: string;
  readonly tokens: { readonly entrada: number; readonly salida: number };
  readonly archivos: readonly {
    readonly nombre: string;
    readonly tipo: 'pdf' | 'planilla';
    readonly paginas: number | null;
    readonly escaneado: boolean;
  }[];
  readonly ficha: Ficha;
  readonly techoNeto: number | null;
  readonly verificacion: Record<Verificacion, number>;
  readonly validaciones: readonly Validacion[];
}

export type ResumenExpediente = Pick<Expediente, 'id' | 'codigo' | 'creado'> & {
  readonly nombre: string | null;
};

const SISTEMA = `Eres un analista de licitaciones públicas chilenas (Mercado Público). Lees bases administrativas, técnicas y anexos, y registras una ficha llamando a la herramienta registrar_ficha.

Reglas:
1. Registra SOLO lo que está escrito en los documentos. Si un dato no aparece, valor null y cita vacía. Nunca lo deduzcas ni lo completes con conocimiento general.
2. Cada dato lleva "cita": el texto copiado EXACTAMENTE como aparece (mismas palabras, sin resumir ni corregir), su "pagina" (número de página del PDF, desde 1) y su "archivo" (nombre exacto del archivo). En Excel, pagina es null y la cita es el contenido de la celda.
3. Si el mismo dato aparece distinto en dos documentos, registra el de mayor prelación según las propias bases y crea una alerta para el foro con ambas citas.
4. No evalúes a ninguna empresa. En requisitosEmpresa solo listas qué se exige y qué efecto tiene (admisibilidad o cuánto puntaje mueve).
5. alertasForo: contradicciones internas o entre documentos (por ejemplo una ponderación distinta del puntaje descrito, un producto cuya descripción contradice su función), cantidades o unidades incoherentes, especificaciones incompletas (concentración, medidas, modelo), criterios mencionados sin ponderación, reglas "por línea" cuando hay un solo monto. Redacta cada una como la pregunta que se enviaría al foro, en tono formal.
6. Montos como número en pesos, sin puntos ni signos (19.623.100 → 19623100). Pesos de criterios en porcentaje (70% → 70).
7. Revisa todas las páginas, incluidas las escaneadas, tablas e imágenes de tablas.`;

@Injectable()
export class BasesService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly lector: LectorDocumentos,
    private readonly anthropic: AnthropicClient,
  ) {}

  get disponible(): boolean {
    return this.anthropic.configurado;
  }

  async analizar(
    archivos: readonly ArchivoSubido[],
    codigo: string,
    mp: DatosMercadoPublico,
  ): Promise<Expediente> {
    const documentos = await this.lector.leer(archivos);
    const {
      datos: ficha,
      tokensEntrada,
      tokensSalida,
    } = await this.anthropic.conHerramienta<Ficha>({
      sistema: SISTEMA,
      contenido: this.contenido(documentos, codigo),
      herramienta: {
        name: 'registrar_ficha',
        description: 'Registra la ficha estructurada de las bases de licitación.',
        input_schema: ESQUEMA_FICHA,
      },
      maxTokens: 16_000,
    });
    const verificacion = verificarFicha(ficha, documentos);
    const codigoFinal = codigo || ficha.identificacion.codigo.valor || '';
    const expediente: Expediente = {
      id: this.idPara(codigoFinal),
      codigo: codigoFinal,
      creado: new Date().toISOString(),
      modelo: this.config.modeloBases,
      tokens: { entrada: tokensEntrada, salida: tokensSalida },
      archivos: documentos.map((d) => ({
        nombre: d.nombre,
        tipo: d.tipo,
        paginas: d.tipo === 'pdf' ? d.paginas.length : null,
        escaneado: d.tipo === 'pdf' && d.escaneado,
      })),
      ficha,
      techoNeto: techoNeto(ficha),
      verificacion,
      validaciones: validarFicha(ficha, verificacion, mp),
    };
    await this.guardar(expediente);
    return expediente;
  }

  async listar(): Promise<ResumenExpediente[]> {
    let nombres: string[];
    try {
      nombres = (await readdir(this.config.carpetaExpedientes)).filter((n) => n.endsWith('.json'));
    } catch {
      return [];
    }
    const resumenes = await Promise.all(
      nombres.map(async (n) => {
        const e = await this.leerArchivo(join(this.config.carpetaExpedientes, n));
        return {
          id: e.id,
          codigo: e.codigo,
          creado: e.creado,
          nombre: e.ficha.identificacion.nombre.valor,
        };
      }),
    );
    return resumenes.sort((a, b) => b.creado.localeCompare(a.creado));
  }

  async leer(id: string): Promise<Expediente> {
    if (!/^[\w.-]+$/.test(id)) throw new NotFoundException('Expediente no encontrado.');
    try {
      return await this.leerArchivo(join(this.config.carpetaExpedientes, `${id}.json`));
    } catch {
      throw new NotFoundException('Expediente no encontrado.');
    }
  }

  private contenido(documentos: readonly Documento[], codigo: string): BloqueContenido[] {
    const bloques: BloqueContenido[] = [];
    for (const d of documentos) {
      if (d.tipo === 'pdf') {
        bloques.push({
          type: 'document',
          title: d.nombre,
          source: {
            type: 'base64',
            media_type: 'application/pdf',
            data: d.contenido.toString('base64'),
          },
        });
      } else {
        bloques.push({ type: 'text', text: `Archivo «${d.nombre}» (Excel):\n${d.texto}` });
      }
    }
    const lista = documentos
      .map((d) =>
        d.tipo === 'pdf'
          ? `- «${d.nombre}»: PDF de ${d.paginas.length} páginas${d.escaneado ? ' (escaneado)' : ''}`
          : `- «${d.nombre}»: Excel`,
      )
      .join('\n');
    bloques.push({
      type: 'text',
      text: `Documentos de la licitación${codigo ? ` ${codigo}` : ''}:\n${lista}\n\nRegistra la ficha completa con registrar_ficha.`,
    });
    return bloques;
  }

  private idPara(codigo: string): string {
    const limpio = codigo.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '');
    return limpio || `sin-codigo-${Date.now()}`;
  }

  private async guardar(e: Expediente): Promise<void> {
    await mkdir(this.config.carpetaExpedientes, { recursive: true });
    const archivo = join(this.config.carpetaExpedientes, `${e.id}.json`);
    await writeFile(`${archivo}.tmp`, JSON.stringify(e, null, 2), 'utf8');
    await rename(`${archivo}.tmp`, archivo);
  }

  private async leerArchivo(ruta: string): Promise<Expediente> {
    return JSON.parse(await readFile(ruta, 'utf8')) as Expediente;
  }
}
