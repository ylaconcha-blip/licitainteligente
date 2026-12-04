import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as ReadableStreamWeb } from 'node:stream/web';
import { pipeline } from 'node:stream/promises';

/** Zips mensuales de órdenes de compra de Datos Abiertos ChileCompra. */
export const URL_ZIPS_OC = 'https://transparenciachc.blob.core.windows.net/oc-da';

/** Últimos `n` meses completos antes de `hoy` (el mes en curso viene incompleto). */
export function mesesCompletos(n: number, hoy = new Date()): string[] {
  const meses: string[] = [];
  for (let i = n; i >= 1; i--) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    meses.push(`${d.getFullYear()}-${d.getMonth() + 1}`);
  }
  return meses;
}

export interface ResultadoDescarga {
  readonly mes: string;
  readonly estado: 'descargado' | 'ya-estaba' | 'error';
  readonly megas: number;
  readonly error?: string;
}

/** Descarga un mes a `<carpeta>/<mes>.zip`. Escribe a `.part` y renombra al terminar. */
export async function descargarMes(
  mes: string,
  carpeta: string,
  base = URL_ZIPS_OC,
): Promise<ResultadoDescarga> {
  const destino = join(carpeta, `${mes}.zip`);
  const existente = await stat(destino).catch(() => null);
  if (existente && existente.size > 0) {
    return { mes, estado: 'ya-estaba', megas: existente.size / 1048576 };
  }
  await mkdir(carpeta, { recursive: true });
  const parcial = `${destino}.part`;
  try {
    const r = await fetch(`${base}/${mes}.zip`, { signal: AbortSignal.timeout(30 * 60_000) });
    if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
    await pipeline(
      Readable.fromWeb(r.body as unknown as ReadableStreamWeb<Uint8Array>),
      createWriteStream(parcial),
    );
    await rename(parcial, destino);
    return { mes, estado: 'descargado', megas: (await stat(destino)).size / 1048576 };
  } catch (e) {
    await rm(parcial, { force: true });
    return { mes, estado: 'error', megas: 0, error: (e as Error).message };
  }
}
