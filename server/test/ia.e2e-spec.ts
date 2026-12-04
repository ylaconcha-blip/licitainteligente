import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { join } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { APP_CONFIG, type AppConfig } from '../src/config/app-config.js';
import { configurarApp } from '../src/configurar-app.js';
import { AnthropicClient } from '../src/ia/anthropic.client.js';
import { carpetaTemporal } from './fixtures.js';

describe('IA (e2e)', () => {
  let app: INestApplication;
  let modeloUsado: string | undefined;

  beforeAll(async () => {
    const { base } = carpetaTemporal();
    process.env['LI_DATOS'] = base;
    process.env['LI_WEB'] = join(base, 'sin-web');
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AnthropicClient)
      .useValue({
        configurado: true,
        conHerramienta: async (o: { modelo?: string }) => {
          modeloUsado = o.modelo;
          return {
            datos: { keywords: [' video institucional', 'Video institucional', 'spot radial', ''] },
            tokensEntrada: 10,
            tokensSalida: 10,
          };
        },
      })
      .compile();
    app = modulo.createNestApplication();
    configurarApp(app, app.get<AppConfig>(APP_CONFIG));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('sugiere keywords sin repetidos ni vacíos, con el modelo rápido', async () => {
    const r = await request(app.getHttpServer())
      .post('/api/ia/keywords')
      .send({ descripcion: 'Productora audiovisual', rubro: 'audiovisual' })
      .expect(201);
    expect(r.body).toEqual({ keywords: ['video institucional', 'spot radial'] });
    expect(modeloUsado).toBe(app.get<AppConfig>(APP_CONFIG).modeloRapido);
  });

  it('pide descripción', async () => {
    const r = await request(app.getHttpServer())
      .post('/api/ia/keywords')
      .send({ descripcion: '', rubro: 'x' })
      .expect(400);
    expect(JSON.stringify(r.body.message)).toContain('Escribe una descripción');
  });
});
