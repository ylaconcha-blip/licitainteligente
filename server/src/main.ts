import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { APP_CONFIG, type AppConfig } from './config/app-config.js';
import { configurarApp } from './configurar-app.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get<AppConfig>(APP_CONFIG);
  configurarApp(app, config);
  await app.listen(config.puerto, config.host);
  new Logger('LicitaInteligente').log(
    `Servidor local en http://localhost:${config.puerto} · zips: ${config.carpetaZips}`,
  );
}
await bootstrap();
