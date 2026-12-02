import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HistorialStore } from './historial.store';

describe('HistorialStore', () => {
  let store: HistorialStore;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(HistorialStore);
    http = TestBed.inject(HttpTestingController);
  });

  it('marca sin servidor cuando localhost no responde, sin mostrar error técnico', async () => {
    const pendiente = store.verificar();
    for (const r of http.match(() => true)) r.error(new ProgressEvent('error'), { status: 0 });
    await pendiente;
    expect(store.conexion()).toBe('sin-servidor');
    expect(store.error()).toBe('');
  });

  it('queda conectado y detecta zips pendientes', async () => {
    const pendiente = store.verificar();
    http
      .expectOne((r) => r.url.endsWith('/api/historial/estado'))
      .flush({ meses: ['2026-10'], lineas: 5, ordenes: 5, proveedores: 3 });
    http
      .expectOne((r) => r.url.endsWith('/api/ingesta'))
      .flush({
        carpetaZips: '/datos/zips',
        mesesCargados: ['2026-10'],
        zips: [{ archivo: 'a', mes: '2026-11', cargado: false }],
        enCurso: null,
        ultimoError: null,
        ultimosResultados: [],
      });
    await pendiente;
    expect(store.conexion()).toBe('conectado');
    expect(store.tieneDatos()).toBe(true);
    expect(store.pendientes().map((z) => z.mes)).toEqual(['2026-11']);
  });
});
