import { TestBed } from '@angular/core/testing';
import { StorageKeys } from '../core/storage/storage-keys';
import { AdjudicacionCompraAgil } from '../domain/compra-agil';
import { CompraAgilStore } from './compra-agil.store';
import { provideHttpClient } from '@angular/common/http';

const adj = (
  codigo: string,
  ganador: string,
  monto: number,
  kw = 'epp',
): AdjudicacionCompraAgil => ({
  codigo,
  nombre: codigo,
  keywords: [kw],
  organismo: 'Org ' + codigo,
  region: '',
  montoDisponible: monto * 2,
  oferentes: 2,
  ganador,
  rutGanador: ganador + '-rut',
  ganadorEsEmt: false,
  montoGanador: monto,
  fecha: '2026-11-01',
  productos: [{ nombre: 'Guantes', cantidad: 1, unidad: 'un' }],
  cotizaciones: [
    { razonSocial: ganador, rut: '', esEmt: false, monto, ganadora: true },
    { razonSocial: 'Otro', rut: '', esEmt: false, monto: monto * 1.5, ganadora: false },
  ],
});

describe('CompraAgilStore (análisis del historial)', () => {
  let store: CompraAgilStore;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      StorageKeys.historialCompraAgil,
      JSON.stringify([
        adj('1', 'ACME', 100),
        adj('2', 'ACME', 300),
        adj('3', 'Beta', 200),
        adj('4', 'Gama', 50, 'video'),
      ]),
    );
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    store = TestBed.inject(CompraAgilStore);
  });

  it('ordena competidores por adjudicaciones', () => {
    const c = store.competidores('epp');
    expect(c.map((x) => x.nombre)).toEqual(['ACME', 'Beta']);
    expect(c[0]).toMatchObject({ adjudicaciones: 2, montoTotal: 400, organismos: 2 });
  });

  it('calcula precios de referencia por keyword', () => {
    const p = store.precios('epp')!;
    expect(p).toMatchObject({ muestras: 3, minimo: 100, mediana: 200, maximo: 300, promedio: 200 });
    expect(p.adjudicadoSobrePresupuesto).toBeCloseTo(0.5);
    expect(p.dispersion).toBeCloseTo(1.5);
    expect(p.topProductos[0]).toEqual({ nombre: 'guantes', veces: 3 });
  });

  it('exporta CSV con encabezado y comillas', () => {
    const csv = store.exportarCsv().split('\n');
    expect(csv[0]).toContain('codigo,nombre');
    expect(csv).toHaveLength(5);
  });
});
