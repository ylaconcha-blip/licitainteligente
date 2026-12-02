import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigModule } from '../config/config.module.js';
import { IngestaModule } from './ingesta.module.js';
import { IngestaService } from './ingesta.service.js';
import { Module } from '@nestjs/common';

@Module({ imports: [ConfigModule, IngestaModule] })
class IngestaCliModule {}

/** `npm run cargar`: carga los zips pendientes sin levantar el servidor web. */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(IngestaCliModule, {
    logger: ['log', 'warn', 'error'],
  });
  const ingesta = app.get(IngestaService);
  const pendientes = ingesta.estado().zips.filter((z) => !z.cargado);
  const log = new Logger('Carga');
  if (!pendientes.length) {
    log.log(`No hay zips nuevos en ${ingesta.estado().carpetaZips}`);
  } else {
    const resultados = await ingesta.cargar(pendientes.map((z) => z.archivo));
    for (const r of resultados) log.log(`${r.mes}: ${r.lineas} líneas, ${r.ordenes} órdenes`);
    const error = ingesta.estado().ultimoError;
    if (error) {
      log.error(error);
      process.exitCode = 1;
    }
  }
  await app.close();
}
await main();
