import { CalculadorCompatibilidad } from './calculador-compatibilidad';
import { EMPRESAS_INICIALES } from './empresa';
import { MapeadorLicitacion } from './mapeador-licitacion';

describe('CalculadorCompatibilidad', () => {
  const calc = new CalculadorCompatibilidad();
  const mapeador = new MapeadorLicitacion();
  const outro = EMPRESAS_INICIALES[0]!;
  const brauer = EMPRESAS_INICIALES[1]!;

  const lic = (nombre: string, monto = 5_000_000) =>
    mapeador.desdeListado(
      { CodigoExterno: 'X', Nombre: nombre, MontoEstimado: monto, CodigoEstado: 5 },
      0,
    );

  it('puntúa más alto una licitación afín a la empresa', () => {
    const video = lic('Producción audiovisual y video institucional');
    expect(calc.licitacion(video, outro)).toBeGreaterThan(calc.licitacion(video, brauer));
  });

  it('penaliza montos sobre el máximo de la empresa', () => {
    expect(calc.licitacion(lic('Spot', 200_000_000), outro)).toBeLessThan(
      calc.licitacion(lic('Spot'), outro),
    );
  });

  it('se mantiene entre 10 y 96', () => {
    const s = calc.licitacion(lic('nada relacionado', 999_000_000), brauer);
    expect(s).toBeGreaterThanOrEqual(10);
    expect(s).toBeLessThanOrEqual(96);
  });

  it('detecta el subrubro de la empresa', () => {
    expect(calc.subrubro(lic('Suministro de EPP y herramientas'), brauer)).toBe('insumos');
    expect(calc.subrubro(lic('Pan y leche'), brauer)).toBeNull();
  });

  it('puntúa Compra Ágil sin ofertas y de monto bajo', () => {
    const ca = {
      codigo: '1',
      nombre: 'EPP guantes',
      organismo: '',
      region: '',
      montoDisponible: 150_000,
      fechaCierre: '',
      fechaPublicacion: '',
      ofertasRecibidas: 0,
    };
    expect(calc.compraAgil(ca, brauer)).toBe(35 + 8 + 15 + 10);
  });
});
