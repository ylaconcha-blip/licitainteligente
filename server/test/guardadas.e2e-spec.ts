import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { APP_CONFIG, type AppConfig } from '../src/config/app-config.js';
import { configurarApp } from '../src/configurar-app.js';
import { carpetaTemporal } from './fixtures.js';

const guardada = (id: string, actualizadoEn: string, nota = '') => ({
  id,
  tipo: 'licitacion',
  codigo: id,
  nombre: `Licitación ${id}`,
  organismo: 'Municipalidad de Arica',
  region: 'Arica y Parinacota',
  monto: 1_000_000,
  empresaRut: '76.146.139-7',
  empresaNombre: 'OUTRO S.A.C.',
  fechaCierre: '2026-12-15T15:00:00',
  fechaPreguntas: '',
  link: 'https://www.mercadopublico.cl',
  estado: 'por-revisar',
  nota,
  estadoMp: 'Publicada',
  cambios: [],
  guardadaEn: actualizadoEn,
  actualizadoEn,
  eliminada: false,
});

describe('Guardadas (e2e)', () => {
  let app: INestApplication;
  let archivo: string;

  beforeAll(async () => {
    const { base } = carpetaTemporal();
    process.env['LI_DATOS'] = base;
    process.env['LI_WEB'] = join(base, 'sin-web');
    archivo = join(base, 'guardadas.json');
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configurarApp(app, app.get<AppConfig>(APP_CONFIG));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('parte vacía', async () => {
    await request(app.getHttpServer()).get('/api/guardadas').expect(200, []);
  });

  it('sincroniza, persiste en disco y gana el cambio más reciente', async () => {
    await request(app.getHttpServer())
      .put('/api/guardadas')
      .send({ items: [guardada('A', '2026-12-03T10:00:00.000Z', 'nueva')] })
      .expect(200);
    const res = await request(app.getHttpServer())
      .put('/api/guardadas')
      .send({
        items: [
          guardada('A', '2026-12-01T10:00:00.000Z', 'vieja'),
          guardada('B', '2026-12-02T10:00:00.000Z'),
        ],
      })
      .expect(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.find((g: { id: string }) => g.id === 'A').nota).toBe('nueva');
    expect(existsSync(archivo)).toBe(true);
  });

  it('acepta listas grandes (más de 100 KB)', async () => {
    const items = Array.from({ length: 400 }, (_, i) =>
      guardada(`G${i}`, '2026-12-02T10:00:00.000Z', 'nota '.repeat(40)),
    );
    const res = await request(app.getHttpServer())
      .put('/api/guardadas')
      .send({ items })
      .expect(200);
    expect(res.body.length).toBeGreaterThanOrEqual(400);
  });

  it('rechaza datos inválidos', async () => {
    await request(app.getHttpServer())
      .put('/api/guardadas')
      .send({ items: [{ ...guardada('X', 'no-es-fecha'), estado: 'otro' }] })
      .expect(400);
  });
});
