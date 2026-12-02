import { TestBed } from '@angular/core/testing';
import { APP_CONFIG, DEFAULT_APP_CONFIG } from '../core/config/app-config';
import { QuotaExceededError } from '../core/http/errors';
import { MercadoPublicoApi, TicketMissingError } from '../data-access/mercado-publico.api';
import { MpLicitacionRaw } from '../domain/mp-raw';
import { LicitacionesStore } from './licitaciones.store';

class FakeMercadoPublicoApi {
  porFechaRespuestas = new Map<number, MpLicitacionRaw[]>();
  activasRespuesta: MpLicitacionRaw[] = [];
  detalles = new Map<string, MpLicitacionRaw>();
  sinTicket = false;
  llamadasDetalle = 0;

  async porFecha(fecha: Date): Promise<MpLicitacionRaw[]> {
    if (this.sinTicket) throw new TicketMissingError();
    const dias = Math.round((Date.now() - fecha.getTime()) / 86_400_000);
    return this.porFechaRespuestas.get(dias) ?? [];
  }
  async activas(): Promise<MpLicitacionRaw[]> {
    return this.activasRespuesta;
  }
  async detalle(codigo: string): Promise<MpLicitacionRaw | null> {
    this.llamadasDetalle++;
    if (codigo === 'CUOTA') throw new QuotaExceededError('Mercado Público');
    return this.detalles.get(codigo) ?? null;
  }
  estaEnCache(): boolean {
    return true;
  }
}

const lic = (codigo: string, nombre: string, estado = 5): MpLicitacionRaw => ({
  CodigoExterno: codigo,
  Nombre: nombre,
  CodigoEstado: estado,
  FechaCierre: '2099-01-01T00:00:00',
});

describe('LicitacionesStore', () => {
  let api: FakeMercadoPublicoApi;
  let store: LicitacionesStore;

  beforeEach(() => {
    localStorage.clear();
    api = new FakeMercadoPublicoApi();
    TestBed.configureTestingModule({
      providers: [
        { provide: MercadoPublicoApi, useValue: api },
        {
          provide: APP_CONFIG,
          useValue: { ...DEFAULT_APP_CONFIG, barridoDias: 4, pausaEntreLlamadasMs: 0 },
        },
      ],
    });
    store = TestBed.inject(LicitacionesStore);
  });

  it('separa vigentes antiguas y recién publicadas, y descarta cerradas', async () => {
    api.porFechaRespuestas.set(0, [lic('R1', 'Video institucional'), lic('C1', 'Cerrada', 6)]);
    api.porFechaRespuestas.set(3, [lic('A1', 'Producción audiovisual')]);
    api.activasRespuesta = [lic('OLD', 'Spot radial'), lic('R1', 'Video institucional')];

    await store.barrer();

    expect(store.estado()).toBe('en-vivo');
    expect(store.resumen()).toMatchObject({ unicas: 4, antiguas: 1, vigentes: 3, descartadas: 1 });
    expect(store.grupoRecientes().visibles.map((l) => l.codigo)).toEqual(['R1']);
    expect(
      store
        .grupoVigentes()
        .visibles.map((l) => l.codigo)
        .sort(),
    ).toEqual(['A1', 'OLD']);
  });

  it('sin ticket usa datos de demostración', async () => {
    api.sinTicket = true;
    await store.barrer();
    expect(store.estado()).toBe('demo');
    expect(store.analizadas().length).toBeGreaterThan(0);
    expect(store.aviso()).toContain('ticket');
  });

  it('al seleccionar trae el detalle y recalcula', async () => {
    api.porFechaRespuestas.set(0, [lic('R1', 'Video institucional')]);
    api.detalles.set('R1', {
      Comprador: { NombreOrganismo: 'Muni Arica' },
      MontoEstimado: 1_000_000,
    });
    await store.barrer();
    await store.seleccionar('R1');
    expect(store.seleccionada()?.organismo).toBe('Muni Arica');
    expect(store.seleccionada()?.detalle).not.toBeNull();
  });

  it('detiene la carga de detalles al agotar la cuota', async () => {
    api.porFechaRespuestas.set(0, [lic('CUOTA', 'Video'), lic('R2', 'Video 2')]);
    await store.barrer();
    await store.cargarDetalles(5);
    expect(store.avisoDetalle()).toContain('429');
  });
});
