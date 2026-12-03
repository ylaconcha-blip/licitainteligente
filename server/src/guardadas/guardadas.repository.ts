import { Inject, Injectable } from '@nestjs/common';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import type { Guardada } from './guardada.js';

/** Guarda la lista en un JSON. Escribe a un temporal y renombra, para no dejar el archivo a medias. */
@Injectable()
export class GuardadasRepository {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async leer(): Promise<Guardada[]> {
    try {
      const datos: unknown = JSON.parse(await readFile(this.config.archivoGuardadas, 'utf8'));
      return Array.isArray(datos) ? (datos as Guardada[]) : [];
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw e;
    }
  }

  async escribir(lista: readonly Guardada[]): Promise<void> {
    const archivo = this.config.archivoGuardadas;
    await mkdir(dirname(archivo), { recursive: true });
    const temporal = `${archivo}.tmp`;
    await writeFile(temporal, JSON.stringify(lista, null, 2), 'utf8');
    await rename(temporal, archivo);
  }
}
