import { CalculadorCompatibilidad, PESOS } from './calculador-compatibilidad';
import { EMPRESAS_INICIALES, Empresa } from './empresa';
import { MapeadorLicitacion } from './mapeador-licitacion';
import { MpItemRaw } from './mp-raw';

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

  const conItems = (nombre: string, descripcion: string, items: MpItemRaw[]) =>
    mapeador.conDetalle(lic(nombre), { Descripcion: descripcion, Items: { Listado: items } });

  it('sin nada del perfil el puntaje es 0', () => {
    const a = calc.licitacion(lic('Servicio de alimentación escolar'), brauer);
    expect(a.score).toBe(0);
    expect(a.motivos).toEqual([]);
  });

  it('encuentra títulos en mayúsculas sin tilde', () => {
    const a = calc.licitacion(lic('COMPRA DE ARTICULOS DE FERRETERIA'), brauer);
    expect(a.score).toBeGreaterThan(0);
    expect(a.motivos[0]).toContain('ferretería');
  });

  it('el título pesa más que la descripción', () => {
    const enTitulo = calc.licitacion(lic('Compra de herramientas'), brauer);
    const enCuerpo = calc.licitacion(
      conItems('Adquisición según bases', 'Compra de herramientas para taller', []),
      brauer,
    );
    expect(enTitulo.score).toBeGreaterThan(enCuerpo.score);
    expect(enCuerpo.score).toBeGreaterThan(0);
  });

  it('suma por categoría ONU de los productos', () => {
    const conOnu: Empresa = { ...brauer, codigosOnu: '4618' };
    const l = conItems('Adquisición según bases', '', [
      { CodigoProducto: 46181504, NombreProducto: 'Guantes' },
    ]);
    const a = calc.licitacion(l, conOnu);
    expect(a.score).toBe(PESOS.categoriaOnu);
    expect(a.motivos).toContain('Categoría ONU 46181504');
    expect(calc.licitacion(l, brauer).score).toBe(0);
  });

  it('suma poco si solo calza el organismo comprador', () => {
    const l = mapeador.conDetalle(lic('Compra de insumos varios'), {
      Comprador: { NombreOrganismo: 'Servicio Agrícola y Ganadero' },
    });
    const conSag: Empresa = { ...outro, keywords: 'servicio agrícola y ganadero' };
    const a = calc.licitacion(l, conSag);
    expect(a.score).toBe(PESOS.organismo);
    expect(a.motivos).toEqual(['Organismo: servicio agrícola y ganadero']);
  });

  it('la exclusión deja el puntaje en 0 aunque calce', () => {
    const conExclusion: Empresa = { ...brauer, exclusiones: 'obra civil' };
    const a = calc.licitacion(lic('Materiales para OBRA CIVIL'), conExclusion);
    expect(a.score).toBe(0);
    expect(a.excluidaPor).toBe('obra civil');
  });

  it('penaliza montos sobre el máximo sin sacarla del Top', () => {
    const normal = calc.licitacion(lic('Spot radial'), outro).score;
    const cara = calc.licitacion(lic('Spot radial', 200_000_000), outro).score;
    expect(cara).toBeLessThan(normal);
    expect(cara).toBeGreaterThan(0);
  });

  it('detecta el subrubro de la empresa', () => {
    expect(calc.licitacion(lic('Suministro de EPP y herramientas'), brauer).subrubro).toBe(
      'insumos',
    );
    expect(calc.licitacion(lic('Pan y leche'), brauer).subrubro).toBeNull();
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
    expect(calc.compraAgil(ca, { ...brauer, exclusiones: 'guantes' })).toBe(0);
  });
});
