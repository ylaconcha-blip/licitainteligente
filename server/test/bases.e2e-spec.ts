import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { join } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AnthropicClient } from '../src/bases/anthropic.client.js';
import { APP_CONFIG, type AppConfig } from '../src/config/app-config.js';
import { configurarApp } from '../src/configurar-app.js';
import { fichaEjemplo } from './ficha-ejemplo.js';
import { carpetaTemporal } from './fixtures.js';
import { pdfMinimo } from './pdf-minimo.js';

describe('Bases (e2e)', () => {
  let app: INestApplication;
  const llamadas: { contenido: { type: string; title?: string }[] }[] = [];
  const anthropicFalso = {
    configurado: true,
    conHerramienta: async (o: { contenido: { type: string; title?: string }[] }) => {
      llamadas.push(o);
      return { datos: fichaEjemplo(), tokensEntrada: 1000, tokensSalida: 500 };
    },
  };

  beforeAll(async () => {
    const { base } = carpetaTemporal();
    process.env['LI_DATOS'] = base;
    process.env['LI_WEB'] = join(base, 'sin-web');
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AnthropicClient)
      .useValue(anthropicFalso)
      .compile();
    app = modulo.createNestApplication();
    configurarApp(app, app.get<AppConfig>(APP_CONFIG));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const pdf = pdfMinimo([
    'ID: 1234-5-LE26 Municipalidad de Prueba Compra de cloro',
    'presupuesto maximo es de $1.190.000 impuesto incluido Oferta Economica 70% Plazo de entrega 30% presencia local',
    '450 UNIDADES CLORO LIQUIDO 10% BIDON 20 LITROS',
  ]);

  it('analiza, verifica citas contra el PDF real y guarda el expediente', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/bases/ficha')
      .field('codigo', '1234-5-LE26')
      .field('montoEstimado', '1000000')
      .attach('archivos', pdf, 'bases.pdf')
      .expect(201);
    expect(llamadas[0]?.contenido[0]).toMatchObject({ type: 'document', title: 'bases.pdf' });
    expect(res.body.id).toBe('1234-5-LE26');
    expect(res.body.techoNeto).toBe(1_000_000);
    expect(res.body.archivos).toEqual([
      { nombre: 'bases.pdf', tipo: 'pdf', paginas: 3, escaneado: false },
    ]);
    expect(res.body.ficha.presupuesto.total.verificacion).toBe('verificada');
    expect(res.body.ficha.productos[1].verificacion).toBe('no-encontrada');
    expect(res.body.verificacion['no-encontrada']).toBe(1);

    const lista = await request(app.getHttpServer()).get('/api/bases/expedientes').expect(200);
    expect(lista.body[0]).toMatchObject({ id: '1234-5-LE26', nombre: 'Compra de cloro' });
    await request(app.getHttpServer()).get('/api/bases/expedientes/1234-5-LE26').expect(200);
    await request(app.getHttpServer()).get('/api/bases/expedientes/..%2Fsecreto').expect(404);
  });

  it('rechaza formatos no soportados y pedidos sin archivos', async () => {
    const r = await request(app.getHttpServer())
      .post('/api/bases/ficha')
      .attach('archivos', Buffer.from('hola'), 'bases.docx')
      .expect(400);
    expect(r.body.message).toContain('PDF y Excel');
    await request(app.getHttpServer()).post('/api/bases/ficha').field('codigo', 'X').expect(400);
  });

  it('informa si el servidor tiene clave', async () => {
    await request(app.getHttpServer()).get('/api/bases/estado').expect(200, { disponible: true });
  });
});
