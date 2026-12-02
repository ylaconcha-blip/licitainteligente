import { MapeadorLicitacion } from './mapeador-licitacion';
import { PoliticaVigencia } from './politica-vigencia';

describe('MapeadorLicitacion', () => {
  const m = new MapeadorLicitacion();

  it('normaliza el listado por fecha', () => {
    const l = m.desdeListado(
      {
        CodigoExterno: '1-1-LE26',
        Nombre: 'X',
        FechaCierre: '2030-01-01T00:00:00',
        CodigoEstado: 5,
        TipoConvocatoria: '0',
      },
      2,
    );
    expect(l).toMatchObject({
      codigo: '1-1-LE26',
      estado: '5',
      convocatoria: 0,
      diasPublicada: 2,
      detalle: null,
      organismo: '',
    });
  });

  it('completa con el detalle sin perder lo del listado', () => {
    const base = m.desdeListado({ CodigoExterno: 'A', Nombre: 'X', MontoEstimado: 100 }, 0);
    const l = m.conDetalle(base, {
      Comprador: { NombreOrganismo: 'Muni "Comillas"' },
      Modalidad: 1,
      Items: { Listado: [{ NombreProducto: 'Guantes', Adjudicacion: { RutProveedor: '1-9' } }] },
    });
    expect(l.organismo).toBe('Muni "Comillas"');
    expect(l.montoEstimado).toBe(100);
    expect(l.detalle?.modalidadPago).toBe('30 días');
    expect(l.detalle?.items[0]?.rutProveedor).toBe('1-9');
  });
});

describe('PoliticaVigencia', () => {
  const m = new MapeadorLicitacion();
  const p = new PoliticaVigencia();
  const ahora = new Date('2026-12-01T12:00:00');

  it('acepta publicadas con cierre futuro', () => {
    expect(
      p.esVigente(
        m.desdeListado({ CodigoEstado: 5, FechaCierre: '2026-12-05T00:00:00' }, 0),
        ahora,
      ),
    ).toBe(true);
  });

  it('rechaza estados distintos de publicada', () => {
    expect(
      p.esVigente(
        m.desdeListado({ CodigoEstado: 6, FechaCierre: '2026-12-05T00:00:00' }, 0),
        ahora,
      ),
    ).toBe(false);
  });

  it('rechaza cierres vencidos más allá de la holgura de 12 h', () => {
    expect(
      p.esVigente(
        m.desdeListado({ CodigoEstado: 5, FechaCierre: '2026-11-30T00:00:00' }, 0),
        ahora,
      ),
    ).toBe(false);
    expect(
      p.esVigente(
        m.desdeListado({ CodigoEstado: 5, FechaCierre: '2026-12-01T06:00:00' }, 0),
        ahora,
      ),
    ).toBe(true);
  });
});
