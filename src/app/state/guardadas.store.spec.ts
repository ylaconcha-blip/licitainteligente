import { TestBed } from '@angular/core/testing';
import { APP_CONFIG, DEFAULT_APP_CONFIG } from '../core/config/app-config';
import { CompraAgilApi } from '../data-access/compra-agil.api';
import { GuardadasApi } from '../data-access/guardadas.api';
import { MercadoPublicoApi } from '../data-access/mercado-publico.api';
import { Guardada, fusionarGuardadas } from '../domain/guardada';
import { MapeadorLicitacion } from '../domain/mapeador-licitacion';
import { MpLicitacionRaw } from '../domain/mp-raw';
import { GuardadasStore } from './guardadas.store';

class ServidorFalso {
  disponible = true;
  datos: Guardada[] = [];
  async sincronizar(items: readonly Guardada[]): Promise<Guardada[]> {
    if (!this.disponible) throw new Error('sin servidor');
    this.datos = fusionarGuardadas(this.datos, items);
    return this.datos;
  }
}

class MpFalso {
  detalles = new Map<string, MpLicitacionRaw>();
  async detalle(codigo: string): Promise<MpLicitacionRaw | null> {
    return this.detalles.get(codigo) ?? null;
  }
}

describe('GuardadasStore', () => {
  let store: GuardadasStore;
  let servidor: ServidorFalso;
  let mp: MpFalso;
  const futuro = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 19);
  const masFuturo = new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 19);
  const lic = new MapeadorLicitacion().desdeListado(
    { CodigoExterno: 'L1', Nombre: 'Video', FechaCierre: futuro },
    0,
  );

  const iniciar = async () => {
    store = TestBed.inject(GuardadasStore);
    await store.sincronizar();
  };

  beforeEach(() => {
    localStorage.clear();
    servidor = new ServidorFalso();
    mp = new MpFalso();
    TestBed.configureTestingModule({
      providers: [
        { provide: GuardadasApi, useValue: servidor },
        { provide: MercadoPublicoApi, useValue: mp },
        { provide: CompraAgilApi, useValue: { detalle: async () => null } },
        { provide: APP_CONFIG, useValue: { ...DEFAULT_APP_CONFIG, pausaDetalleMs: 0 } },
      ],
    });
  });

  it('guarda, sincroniza con el servidor y permite quitar', async () => {
    await iniciar();
    store.alternarLicitacion(lic);
    await store.sincronizar();
    expect(store.esGuardada('licitacion', 'L1')).toBe(true);
    expect(store.sincronizacion()).toBe('sincronizado');
    expect(servidor.datos).toHaveLength(1);

    store.alternarLicitacion(lic);
    await store.sincronizar();
    expect(store.esGuardada('licitacion', 'L1')).toBe(false);
    expect(servidor.datos[0]?.eliminada).toBe(true);
  });

  it('sin servidor queda en el navegador y sube al volver', async () => {
    servidor.disponible = false;
    await iniciar();
    store.alternarLicitacion(lic);
    await store.sincronizar();
    expect(store.sincronizacion()).toBe('navegador');
    expect(JSON.parse(localStorage.getItem('li2.guardadas') ?? '[]')).toHaveLength(1);

    servidor.disponible = true;
    await store.sincronizar();
    expect(servidor.datos).toHaveLength(1);
  });

  it('trae lo guardado desde otro computador', async () => {
    servidor.datos = [
      {
        ...(await (async () => {
          await iniciar();
          store.alternarLicitacion(lic);
          await store.sincronizar();
          return servidor.datos[0]!;
        })()),
        id: 'licitacion:OTRA',
        codigo: 'OTRA',
      },
    ];
    await store.sincronizar();
    expect(store.esGuardada('licitacion', 'OTRA')).toBe(true);
  });

  it('detecta cambios de cierre y estado en Mercado Público', async () => {
    await iniciar();
    store.alternarLicitacion(lic);
    store.cambiarNota('licitacion:L1', 'cotizar');
    mp.detalles.set('L1', { Estado: 'Publicada', Fechas: { FechaCierre: futuro } });
    await store.revisarCambios();
    mp.detalles.set('L1', { Estado: 'Suspendida', Fechas: { FechaCierre: masFuturo } });
    await store.revisarCambios();

    const g = store.visibles()[0]!;
    expect(g.fechaCierre).toBe(masFuturo);
    expect(g.nota).toBe('cotizar');
    expect(g.cambios.some((c) => c.includes('cierre'))).toBe(true);
    expect(g.cambios.some((c) => c.includes('Publicada → Suspendida'))).toBe(true);
  });

  it('en la compilación estática no intenta sincronizar', async () => {
    TestBed.overrideProvider(APP_CONFIG, {
      useValue: { ...DEFAULT_APP_CONFIG, conServidor: false, pausaDetalleMs: 0 },
    });
    servidor.disponible = true;
    await iniciar();
    store.alternarLicitacion(lic);
    await store.sincronizar();
    expect(store.esGuardada('licitacion', 'L1')).toBe(true);
    expect(servidor.datos).toEqual([]);
    expect(store.sincronizacion()).toBe('navegador');
  });
});
