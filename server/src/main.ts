import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { networkInterfaces } from 'node:os';
import {
  APP_CONFIG,
  escuchaFuera,
  tieneControlDeAcceso,
  type AppConfig,
} from './config/app-config.js';
import { configurarApp } from './configurar-app.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get<AppConfig>(APP_CONFIG);
  const log = new Logger('LicitaInteligente');
  if (escuchaFuera(config) && !tieneControlDeAcceso(config)) {
    log.error(
      `Para escuchar en ${config.host} define LI_CLAVE (y opcionalmente LI_USUARIO), o LI_RED_LOCAL_SIN_CLAVE=1 para abrirlo solo a tu red local: sin control, cualquiera con la dirección usaría tu clave de Anthropic.`,
    );
    await app.close();
    process.exitCode = 1;
    return;
  }
  configurarApp(app, config);
  await app.listen(config.puerto, config.host);
  log.log(
    `Servidor en http://localhost:${config.puerto}${config.acceso ? ' (con clave de acceso)' : ''} · datos: ${config.carpetaParquet}`,
  );
  if (escuchaFuera(config)) {
    const acceso = config.redLocalSinClave ? 'sin clave' : 'con clave';
    for (const ip of direccionesDeRed())
      log.log(`Desde tu red (${acceso}): http://${ip}:${config.puerto}`);
  }
  if (!config.anthropicKey)
    log.warn('Sin ANTHROPIC_API_KEY: la ficha de bases y las sugerencias con IA no funcionarán.');
}
/** IPv4 de este equipo en la red local, para mostrar la dirección que usan los otros equipos. */
function direccionesDeRed(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i!.address);
}

await bootstrap();
