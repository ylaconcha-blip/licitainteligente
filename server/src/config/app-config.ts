import { resolve } from 'node:path';

/** Configuración del servidor local. Todo se puede cambiar con variables de entorno. */
export interface AppConfig {
  readonly puerto: number;
  /** Solo escucha en este equipo: la base no queda expuesta a la red local. */
  readonly host: string;
  /** Carpeta donde se dejan los zips mensuales de Datos Abiertos. */
  readonly carpetaZips: string;
  /** Carpeta donde se guardan los Parquet. */
  readonly carpetaParquet: string;
  /** Build de la app web; si existe, el servidor la sirve en la raíz. */
  readonly carpetaWeb: string;
  readonly origenesPermitidos: readonly string[];
  readonly memoriaDuckDb: string;
  /** Archivo JSON con las licitaciones y Compras Ágiles guardadas para revisar. */
  readonly archivoGuardadas: string;
  /** Fichas de bases ya analizadas, una por licitación. */
  readonly carpetaExpedientes: string;
  /** Clave de la API de Anthropic. Solo vive en el servidor (archivo .env). */
  readonly anthropicKey: string;
  /** Modelo que lee las bases: necesita precisión en tablas y citas. */
  readonly modeloBases: string;
  /** Modelo para tareas cortas (sugerir keywords). */
  readonly modeloRapido: string;
}

export const APP_CONFIG = Symbol('APP_CONFIG');

export function cargarConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const base = resolve(env['LI_DATOS'] ?? 'datos');
  return {
    puerto: Number(env['PORT'] ?? 3000),
    host: env['LI_HOST'] ?? '127.0.0.1',
    carpetaZips: resolve(env['LI_ZIPS'] ?? `${base}/zips`),
    carpetaParquet: resolve(env['LI_PARQUET'] ?? `${base}/parquet`),
    carpetaWeb: resolve(env['LI_WEB'] ?? '../dist/licita-beta/browser'),
    origenesPermitidos: (
      env['LI_ORIGENES'] ?? 'https://ylaconcha-blip.github.io,http://localhost:4200'
    )
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    memoriaDuckDb: env['LI_MEMORIA'] ?? '2GB',
    archivoGuardadas: resolve(env['LI_GUARDADAS'] ?? `${base}/guardadas.json`),
    carpetaExpedientes: resolve(env['LI_EXPEDIENTES'] ?? `${base}/expedientes`),
    anthropicKey: env['ANTHROPIC_API_KEY'] ?? '',
    modeloBases: env['LI_MODELO_BASES'] ?? 'claude-sonnet-5-5',
    modeloRapido: env['LI_MODELO_RAPIDO'] ?? 'claude-haiku-5-5',
  };
}
