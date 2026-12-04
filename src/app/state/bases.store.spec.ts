import { TestBed } from '@angular/core/testing';
import { BasesApi } from '../data-access/bases.api';
import { MercadoPublicoApi } from '../data-access/mercado-publico.api';
import { DatosMpBases, Expediente } from '../domain/ficha-bases';
import { BasesStore } from './bases.store';

class BasesApiFalsa {
  disponible = true;
  enviado: { nombres: string[]; codigo: string; mp: DatosMpBases } | null = null;
  async estado() {
    return { disponible: this.disponible };
  }
  async expedientes() {
    return [];
  }
  async analizar(archivos: readonly File[], codigo: string, mp: DatosMpBases) {
    this.enviado = { nombres: archivos.map((a) => a.name), codigo, mp };
    return { id: codigo, codigo } as unknown as Expediente;
  }
}

const archivo = (nombre: string) => new File(['x'], nombre);

describe('BasesStore', () => {
  let store: BasesStore;
  let api: BasesApiFalsa;
  let mpFalla = false;

  beforeEach(() => {
    api = new BasesApiFalsa();
    mpFalla = false;
    TestBed.configureTestingModule({
      providers: [
        { provide: BasesApi, useValue: api },
        {
          provide: MercadoPublicoApi,
          useValue: {
            detalle: async () => {
              if (mpFalla) throw new Error('sin ticket');
              return {
                MontoEstimado: '19623100',
                Fechas: { FechaCierre: '2026-12-10T15:00:00', FechaFinal: '2026-12-06T15:00:00' },
              };
            },
          },
        },
      ],
    });
    store = TestBed.inject(BasesStore);
  });

  it('solo acepta PDF y Excel, sin repetir', async () => {
    await store.verificar();
    store.agregar([archivo('bases.pdf'), archivo('anexo.xlsx'), archivo('carta.docx')]);
    expect(store.error()).toContain('PDF y Excel');
    store.agregar([archivo('bases.pdf')]);
    expect(store.archivos().map((a) => a.name)).toEqual(['bases.pdf', 'anexo.xlsx']);
  });

  it('envía los archivos con el monto y las fechas de la ficha MP', async () => {
    await store.verificar();
    store.agregar([archivo('bases.pdf')]);
    store.codigo.set(' 2467-125-LE26 ');
    await store.analizar();
    expect(api.enviado).toEqual({
      nombres: ['bases.pdf'],
      codigo: '2467-125-LE26',
      mp: {
        montoEstimado: 19623100,
        fechaCierre: '2026-12-10T15:00:00',
        fechaPreguntas: '2026-12-06T15:00:00',
      },
    });
    expect(store.expediente()?.id).toBe('2467-125-LE26');
    expect(store.archivos()).toEqual([]);
  });

  it('sigue sin datos MP si la consulta falla, y no analiza sin clave en el servidor', async () => {
    mpFalla = true;
    await store.verificar();
    store.agregar([archivo('bases.pdf')]);
    store.codigo.set('X-1');
    await store.analizar();
    expect(api.enviado?.mp).toEqual({});

    api.disponible = false;
    await store.verificar();
    expect(store.servidor()).toBe('sin-clave');
    expect(store.puedeAnalizar()).toBe(false);
  });
});
