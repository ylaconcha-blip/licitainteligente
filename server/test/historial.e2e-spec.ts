import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { join } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { APP_CONFIG, type AppConfig } from '../src/config/app-config.js';
import { configurarApp } from '../src/configurar-app.js';
import { IngestaService } from '../src/ingesta/ingesta.service.js';
import { LINEAS_OCTUBRE, carpetaTemporal, crearZip, csvDatosAbiertos } from './fixtures.js';

describe('Historial (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const { base, zips } = carpetaTemporal();
    process.env['LI_DATOS'] = base;
    process.env['LI_WEB'] = join(base, 'sin-web');
    await crearZip(join(zips, '2026-10.zip'), 'lic_2026-10.csv', csvDatosAbiertos(LINEAS_OCTUBRE));

    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configurarApp(app, app.get<AppConfig>(APP_CONFIG));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('informa la base vacía antes de cargar', async () => {
    await request(app.getHttpServer())
      .get('/api/historial/estado')
      .expect(200, { meses: [], lineas: 0, ordenes: 0, proveedores: 0 });
    await request(app.getHttpServer())
      .post('/api/historial/productos/buscar')
      .send({ incluye: 'cloro' })
      .expect(503);
  });

  it('carga el zip del mes (windows-1252, coma decimal) y lo informa', async () => {
    const ingesta = app.get(IngestaService);
    expect(ingesta.estado().zips).toMatchObject([{ mes: '2026-10', cargado: false }]);
    const [resultado] = await ingesta.cargar(ingesta.estado().zips.map((z) => z.archivo));
    expect(resultado).toMatchObject({ mes: '2026-10', lineas: 5, ordenes: 5 });

    const res = await request(app.getHttpServer()).get('/api/historial/estado').expect(200);
    expect(res.body).toEqual({ meses: ['2026-10'], lineas: 5, ordenes: 5, proveedores: 3 });
  });

  it('busca un producto con incluye / requiere / excluye y devuelve precios e incumbentes', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/historial/productos/buscar')
      .send({
        incluye: 'CLORO.{0,30}(LIQUIDO|HIPOCLORITO)|HIPOCLORITO DE SODIO',
        requiere: '20 ?(LT|L\\b|LITRO)',
        excluye: 'GEL',
      })
      .expect(200);
    expect(res.body.estadistica).toMatchObject({
      lineas: 3,
      ordenes: 3,
      mediana: 12500,
      minimo: 11000,
      maximo: 13500,
    });
    expect(res.body.muestra).toBe('suficiente');
    expect(res.body.proveedores[0]).toMatchObject({
      rut: '76.266.888-2',
      nombre: 'MOCAVA LTDA',
      ordenes: 2,
      calificacion: 4.8,
      porcentajeCompraAgil: 50,
    });
    expect(res.body.lineas[0].organismo).toBeTruthy();
  });

  it('filtra por organismo y región sin importar tildes', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/historial/productos/buscar')
      .send({ incluye: 'clor', excluye: 'gel', organismo: 'chillan', region: 'nuble' })
      .expect(200);
    expect(res.body.estadistica.ordenes).toBe(2);
    expect(res.body.muestra).toBe('referencial');
  });

  it('rechaza un patrón inválido o campos desconocidos con 400', async () => {
    await request(app.getHttpServer())
      .post('/api/historial/productos/buscar')
      .send({ incluye: 'CLORO(' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/historial/productos/buscar')
      .send({ incluye: 'x', otro: 1 })
      .expect(400);
  });

  it('entrega la ficha de un proveedor por RUT', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/historial/proveedores/76.731.190-7')
      .expect(200);
    expect(res.body.proveedor).toMatchObject({ nombre: 'BRAUER SpA', ordenes: 1, montoNeto: 85.5 });
    expect(res.body.organismos[0]).toMatchObject({ organismo: 'Hospital Regional', ordenes: 1 });
  });

  it('busca organismos por nombre', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/historial/organismos')
      .query({ q: 'hospital' })
      .expect(200);
    expect(res.body).toEqual([{ codigo: '200', nombre: 'Hospital Regional', sector: 'Salud' }]);
  });
});
