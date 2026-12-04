import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { exigirAcceso } from './acceso.js';
import type { AppConfig } from './config/app-config.js';

/** Configuración HTTP compartida por main.ts y las pruebas e2e. */
export function configurarApp(app: INestApplication, config: AppConfig): void {
  // Guardadas se sincroniza entera: con cientos de ítems supera el límite de 100 KB de Express.
  (app as NestExpressApplication).useBodyParser('json', { limit: '5mb' });
  if (config.acceso) app.use(exigirAcceso(config.acceso.usuario, config.acceso.clave));
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  // Chrome pide permiso explícito para que un sitio público (GitHub Pages) llame a localhost.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.headers['access-control-request-private-network']) {
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
    }
    next();
  });
  app.enableCors({ origin: [...config.origenesPermitidos], methods: ['GET', 'POST', 'PUT'] });
}
