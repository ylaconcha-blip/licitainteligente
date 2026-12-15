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
          useValue: {
            ...DEFAULT_APP_CONFIG,
            barridoDias: 4,
            pausaEntreLlamadasMs: 0,
            pausaDetalleMs: 0,
          },
        },
      ],
    });
    store = TestBed.inject(LicitacionesStore);
  });

  it('muestra un Top único de afines y descarta cerradas', async () => {
    api.porFechaRespuestas.set(0, [lic('R1', 'Video institucional'), lic('C1', 'Cerrada', 6)]);
    api.porFechaRespuestas.set(3, [lic('A1', 'PRODUCCION AUDIOVISUAL'), lic('N1', 'Pan y leche')]);
    api.activasRespuesta = [lic('OLD', 'Spot radial'), lic('R1', 'Video institucional')];

    await store.barrer();

    expect(store.estado()).toBe('en-vivo');
    expect(store.resumen()).toMatchObject({ unicas: 5, antiguas: 1, vigentes: 4, descartadas: 1 });
    expect(
      store
        .visibles()
        .map((l) => l.codigo)
        .sort(),
    ).toEqual(['A1', 'OLD', 'R1']);
    store.modo.set('todas');
    expect(store.visibles().map((l) => l.codigo)).toContain('N1');
  });

  it('lee el detalle de las candidatas y puntúa por sus productos', async () => {
    api.porFechaRespuestas.set(0, [lic('D1', 'Video sin más datos'), lic('N1', 'Pan y leche')]);
    api.detalles.set('D1', {
      Descripcion: 'Incluye fotografía y difusión',
      Items: { Listado: [{ CodigoProducto: 82131600, NombreProducto: 'Fotografía' }] },
    });

    await store.barrer();

    expect(api.llamadasDetalle).toBe(1);
    expect(store.resumen()?.detallesLeidos).toBe(1);
    const d1 = store.visibles().find((l) => l.codigo === 'D1');
    expect(d1?.conceptos).toEqual([
      'Producción audiovisual',
      'Fotografía',
      'Difusión y comunicaciones',
    ]);
    expect(d1?.motivos[1]).toMatch(/^Fotografía \(descripción\/productos\)/);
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

  it('si se agota la cuota al leer detalles lo informa y conserva el barrido', async () => {
    api.porFechaRespuestas.set(0, [lic('CUOTA', 'Video'), lic('R2', 'Video 2')]);
    await store.barrer();
    expect(store.estado()).toBe('en-vivo');
    expect(store.resumen()?.avisoDetalles).toContain('429');
    expect(store.afines().length).toBe(2);
  });

  it('abrir una licitación no la saca de la lista aunque el detalle cambie su puntaje', async () => {
    api.porFechaRespuestas.set(
      0,
      Array.from({ length: 12 }, (_, i) => lic(`V${i}`, `Video institucional ${i}`)),
    );
    await store.barrer();
    const antes = store.visibles().map((l) => l.codigo);
    expect(antes).toHaveLength(10);

    const elegida = antes[4]!;
    api.detalles.set(elegida, {
      ...lic(elegida, 'Video institucional'),
      Descripcion: 'Instalación de videovigilancia',
    });
    await store.seleccionar(elegida);

    expect(store.seleccionada()?.excluidaPor).toBe('videovigilancia');
    expect(store.visibles().map((l) => l.codigo)).toEqual(antes);

    store.cerrar();
    expect(store.visibles().map((l) => l.codigo)).not.toContain(elegida);
  });
});
