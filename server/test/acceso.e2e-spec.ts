import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { join } from 'node:path';
import request from 'supertest';
import { esDireccionLocal } from '../src/acceso.js';
import { AppModule } from '../src/app.module.js';
import {
  APP_CONFIG,
  cargarConfig,
  escuchaFuera,
  tieneControlDeAcceso,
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
    expect(cargarConfig({ LI_RED_LOCAL_SIN_CLAVE: '1' }).redLocalSinClave).toBe(true);
    expect(tieneControlDeAcceso(cargarConfig({}))).toBe(false);
    expect(tieneControlDeAcceso(cargarConfig({ LI_RED_LOCAL_SIN_CLAVE: '1' }))).toBe(true);
  });
});

describe('Red local sin clave (e2e)', () => {
  let app: INestApplication;

  async function crear(acceso: AppConfig['acceso']): Promise<INestApplication> {
    const { base } = carpetaTemporal();
    process.env['LI_DATOS'] = base;
    process.env['LI_WEB'] = join(base, 'sin-web');
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const nueva = modulo.createNestApplication();
    configurarApp(nueva, {
      ...nueva.get<AppConfig>(APP_CONFIG),
      acceso,
      redLocalSinClave: true,
    });
    await nueva.init();
    return nueva;
  }

  afterEach(async () => {
    await app.close();
  });

  it('deja entrar sin clave a un equipo de la red local', async () => {
    app = await crear(null);
    await request(app.getHttpServer()).get('/api/guardadas').expect(200);
  });

  it('lo que llega por un proxy no cuenta como red local', async () => {
    app = await crear(null);
    await request(app.getHttpServer())
      .get('/api/guardadas')
      .set('X-Forwarded-For', '203.0.113.9')
      .expect(403);
  });

  it('por un proxy, con clave definida, la pide', async () => {
    app = await crear({ usuario: 'ana', clave: 'secreta' });
    await request(app.getHttpServer())
      .get('/api/guardadas')
      .set('X-Forwarded-For', '203.0.113.9')
      .expect(401);
  });

  it('reconoce las direcciones de red local', () => {
    for (const ip of [
      '192.168.1.23',
      '10.0.0.5',
      '172.20.1.1',
      '127.0.0.1',
      '::1',
      '::ffff:192.168.0.9',
      'fe80::1',
      'fd12::3',
    ])
      expect(esDireccionLocal(ip)).toBe(true);
    for (const ip of [
      '100.64.3.2',
      '172.32.0.1',
      '8.8.8.8',
      '203.0.113.9',
      '2001:db8::1',
      undefined,
    ])
      expect(esDireccionLocal(ip)).toBe(false);
  });
});
