import { CalculadorCompatibilidad, PESOS } from './calculador-compatibilidad';
import { EMPRESAS_INICIALES, Empresa, completarEmpresa } from './empresa';
import { PESO_CONCEPTO } from './mapa-busqueda';
import { MapeadorLicitacion } from './mapeador-licitacion';
import { MpItemRaw } from './mp-raw';

describe('CalculadorCompatibilidad', () => {
  const calc = new CalculadorCompatibilidad();
  const mapeador = new MapeadorLicitacion();
  const outro = EMPRESAS_INICIALES.find((e) => e.id === 'outro')!;
  const brauer = EMPRESAS_INICIALES.find((e) => e.id === 'brauer')!;

  const lic = (nombre: string, monto = 5_000_000) =>
    mapeador.desdeListado(
      { CodigoExterno: 'X', Nombre: nombre, MontoEstimado: monto, CodigoEstado: 5 },
      0,
    );

  const conItems = (nombre: string, descripcion: string, items: MpItemRaw[]) =>
    mapeador.conDetalle(lic(nombre), { Descripcion: descripcion, Items: { Listado: items } });

  it('sin nada del mapa el puntaje es 0', () => {
    const a = calc.licitacion(lic('Servicio de alimentación escolar'), brauer);
    expect(a.score).toBe(0);
    expect(a.conceptos).toEqual([]);
  });

  it('encuentra lo audiovisual y el equipamiento que antes no aparecía', () => {
    const casos = [
      'REALIZACIÓN DE CÁPSULAS AUDIOVISUALES PROGRAMA SENDA',
      'Registro fotográfico de actividades comunales',
      'ADQUISICION DE PANTALLAS INTERACTIVAS PARA ESCUELAS',
      'Compra de proyectores y telón para sala multiuso',
    ];
    for (const titulo of casos) {
      expect(calc.licitacion(lic(titulo), outro).score, titulo).toBe(PESO_CONCEPTO.alta.titulo);
    }
  });

  it('un evento con muchas palabras no le gana a un trabajo audiovisual', () => {
    const evento = calc.licitacion(
      lic('Producción técnica festival, concierto y espectáculo artístico en teatro'),
      outro,
    );
    const capsulas = calc.licitacion(lic('Realización de cápsulas audiovisuales'), outro);
    expect(evento.conceptos).toEqual(['Eventos y espectáculos']);
    expect(capsulas.score).toBeGreaterThan(evento.score);
  });

  it('suma cada concepto una vez y explica qué calzó', () => {
    const a = calc.licitacion(lic('Producción de video y registro fotográfico'), outro);
    expect(a.score).toBe(2 * PESO_CONCEPTO.alta.titulo);
    expect(a.conceptos).toEqual(['Producción audiovisual', 'Fotografía']);
    expect(a.motivos[0]).toBe('Producción audiovisual: video');
  });

  it('el título pesa más que la descripción', () => {
    const enTitulo = calc.licitacion(lic('Compra de herramientas'), brauer);
    const enCuerpo = calc.licitacion(
      conItems('Adquisición según bases', 'Compra de herramientas para taller', []),
      brauer,
    );
    expect(enTitulo.score).toBe(PESO_CONCEPTO.alta.titulo);
    expect(enCuerpo.score).toBe(PESO_CONCEPTO.alta.cuerpo);
    expect(enCuerpo.motivos[0]).toContain('(descripción/productos)');
  });

  it('evita las palabras ambiguas del tesauro', () => {
    expect(calc.licitacion(lic('Pantalla facial para personal de salud'), outro).score).toBe(0);
    expect(calc.licitacion(lic('Cámaras de seguridad para el municipio'), outro).score).toBe(0);
  });

  it('suma por código ONU de un concepto y lo nombra', () => {
    const l = conItems('Adquisición según bases', '', [
      { CodigoProducto: 46181504, NombreProducto: 'Artículo genérico' },
    ]);
    const a = calc.licitacion(l, brauer);
    expect(a.score).toBe(PESOS.categoriaOnu);
    expect(a.conceptos).toEqual(['EPP y ropa de trabajo']);
    expect(a.motivos).toContain('Código ONU 46181504 (EPP y ropa de trabajo)');
    expect(calc.licitacion(l, outro).score).toBe(0);
  });

  it('un concepto solo con códigos también cuenta', () => {
    const l = conItems('Adquisición según bases', '', [
      { CodigoProducto: 45111616, NombreProducto: 'Proyectores de video' },
    ]);
    const soloCodigos: Empresa = {
      ...outro,
      conceptos: [{ nombre: 'Proyectores', prioridad: 'alta', terminos: '', codigos: '451116' }],
    };
    expect(calc.licitacion(l, soloCodigos).score).toBe(PESOS.categoriaOnu);
  });

  it('suma poco si solo calza el organismo comprador', () => {
    const l = mapeador.conDetalle(lic('Compra de insumos varios'), {
      Comprador: { NombreOrganismo: 'Servicio Agrícola y Ganadero' },
    });
    const conSag: Empresa = {
      ...outro,
      conceptos: [
        {
          nombre: 'SAG',
          prioridad: 'media',
          terminos: 'servicio agrícola y ganadero',
          codigos: '',
        },
      ],
    };
    expect(calc.licitacion(l, conSag).score).toBe(PESOS.organismo);
  });

  it('la exclusión deja el puntaje en 0 aunque calce', () => {
    const a = calc.licitacion(lic('Materiales de construcción para OBRA CIVIL'), brauer);
    expect(a.score).toBe(0);
    expect(a.excluidaPor).toBe('obra civil');
  });

  it('penaliza montos sobre el máximo sin sacarla del Top', () => {
    const normal = calc.licitacion(lic('Spot radial'), outro).score;
    const cara = calc.licitacion(lic('Spot radial', 200_000_000), outro).score;
    expect(cara).toBeLessThan(normal);
    expect(cara).toBeGreaterThan(0);
  });

  it('las keywords sueltas de antes pasan a un concepto sin perderse', () => {
    const migrada = completarEmpresa({
      id: 'x',
      nombre: 'Antigua',
      keywords: 'video, fotografía',
      subrubros: ['eventos'],
      codigosOnu: '4511',
    });
    expect(migrada.conceptos).toEqual([
      {
        nombre: 'Keywords anteriores',
        prioridad: 'media',
        terminos: 'video, fotografía',
        codigos: '',
      },
      { nombre: 'Códigos ONU anteriores', prioridad: 'media', terminos: '', codigos: '4511' },
    ]);
    expect('subrubros' in migrada).toBe(false);
    expect('codigosOnu' in migrada).toBe(false);
    expect(calc.licitacion(lic('Video institucional'), migrada).score).toBe(
      PESO_CONCEPTO.media.titulo,
    );
  });

  it('puntúa Compra Ágil sin ofertas y de monto bajo', () => {
    const ca = {
      codigo: '1',
      nombre: 'EPP guantes de seguridad',
      organismo: '',
      region: '',
      montoDisponible: 150_000,
      fechaCierre: '',
      fechaPublicacion: '',
      ofertasRecibidas: 0,
    };
    expect(calc.compraAgil(ca, brauer)).toBe(
      35 + Math.round(PESO_CONCEPTO.alta.titulo / 3) + 15 + 10,
    );
    expect(calc.calzaConMapa(ca.nombre, brauer)).toBe(true);
    expect(calc.compraAgil(ca, { ...brauer, exclusiones: 'guantes' })).toBe(0);
  });
});
