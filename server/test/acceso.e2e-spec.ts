import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { join } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import {
  APP_CONFIG,
  cargarConfig,
  escuchaFuera,
  type AppConfig,
} from '../src/config/app-config.js';
import { configurarApp } from '../src/configurar-app.js';
import { carpetaTemporal } from './fixtures.js';

describe('Acceso con clave (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const { base } = carpetaTemporal();
    process.env['LI_DATOS'] = base;
    process.env['LI_WEB'] = join(base, 'sin-web');
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configurarApp(app, {
      ...app.get<AppConfig>(APP_CONFIG),
      acceso: { usuario: 'ana', clave: 'secreta' },
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const basic = (u: string, c: string) => `Basic ${Buffer.from(`${u}:${c}`).toString('base64')}`;

  it('pide clave y rechaza una incorrecta', async () => {
    const r = await request(app.getHttpServer()).get('/api/guardadas').expect(401);
    expect(r.headers['www-authenticate']).toContain('Basic');
    await request(app.getHttpServer())
      .get('/api/guardadas')
      .set('Authorization', basic('ana', 'mala'))
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/guardadas')
      .set('Authorization', basic('otra', 'secreta'))
      .expect(401);
  });

  it('deja pasar con usuario y clave correctos', async () => {
    await request(app.getHttpServer())
      .get('/api/guardadas')
      .set('Authorization', basic('ana', 'secreta'))
      .expect(200);
  });

  it('lee la clave del entorno y sabe cuándo el servidor queda expuesto', () => {
    expect(cargarConfig({ LI_CLAVE: 'x' }).acceso).toEqual({ usuario: 'licita', clave: 'x' });
    expect(cargarConfig({}).acceso).toBeNull();
    expect(escuchaFuera({ host: '127.0.0.1' })).toBe(false);
    expect(escuchaFuera({ host: '0.0.0.0' })).toBe(true);
  });
});
