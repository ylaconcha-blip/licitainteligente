import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { APP_CONFIG, escuchaFuera, type AppConfig } from './config/app-config.js';
import { configurarApp } from './configurar-app.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get<AppConfig>(APP_CONFIG);
  const log = new Logger('LicitaInteligente');
  if (escuchaFuera(config) && !config.acceso) {
    log.error(
      `Para escuchar en ${config.host} define LI_CLAVE (y opcionalmente LI_USUARIO): sin clave, cualquiera con la dirección usaría tu clave de Anthropic.`,
    );
    await app.close();
    process.exitCode = 1;
    return;
  }
  configurarApp(app, config);
  await app.listen(config.puerto, config.host);
  log.log(
    `Servidor en http://${escuchaFuera(config) ? config.host : 'localhost'}:${config.puerto}${config.acceso ? ' (con clave de acceso)' : ''} · datos: ${config.carpetaParquet}`,
  );
  if (!config.anthropicKey)
    log.warn('Sin ANTHROPIC_API_KEY: la ficha de bases y las sugerencias con IA no funcionarán.');
}
await bootstrap();
