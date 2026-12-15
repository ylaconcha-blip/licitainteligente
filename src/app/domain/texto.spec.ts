import { Termino, TextoBuscable, normalizar, raiz } from './texto';

describe('texto', () => {
  const calza = (termino: string, texto: string) =>
    new Termino(termino).calzaCon(new TextoBuscable(texto));

  it('normaliza tildes, mayúsculas y signos', () => {
    expect(normalizar('ADQUISICIÓN de EPP/Ferretería')).toBe('adquisicion de epp ferreteria');
  });

  it('obtiene la raíz sin plural ni género', () => {
    expect(raiz('materiales')).toBe('material');
    expect(raiz('herramientas')).toBe('herramient');
    expect(raiz('electricos')).toBe('electric');
    expect(raiz('epp')).toBe('epp');
  });

  it('calza sin importar tildes ni mayúsculas', () => {
    expect(calza('ferretería', 'COMPRA ARTICULOS DE FERRETERIA')).toBe(true);
    expect(calza('producción', 'Produccion audiovisual')).toBe(true);
  });

  it('calza singular con plural y masculino con femenino', () => {
    expect(calza('materiales', 'MATERIAL DE ASEO')).toBe(true);
    expect(calza('herramienta', 'Herramientas eléctricas')).toBe(true);
    expect(calza('eléctrico', 'insumos eléctricos y material eléctrica')).toBe(true);
  });

  it('una frase exige todas sus palabras, en cualquier orden', () => {
    expect(calza('insumos industriales', 'Industriales: compra de insumos')).toBe(true);
    expect(calza('insumos industriales', 'Compra de insumos médicos')).toBe(false);
    expect(calza('protección personal', 'Elementos de protección personal')).toBe(true);
  });

  it('no confunde una palabra con otra más larga que la contiene', () => {
    expect(calza('audio', 'Cápsulas audiovisuales')).toBe(false);
    expect(calza('video', 'Sistema de videovigilancia')).toBe(false);
    expect(calza('proyector', 'Proyecto de mejoramiento')).toBe(false);
    expect(calza('capacitación', 'Capacitaciones en terreno')).toBe(true);
  });

  it('las palabras cortas se buscan exactas', () => {
    expect(calza('EPP', 'Adquisición de EPP')).toBe(true);
    expect(calza('ti', 'Adquisición de tintas')).toBe(false);
    expect(calza('sag', 'Mensajería')).toBe(false);
  });

  it('separa la lista y quita repetidos equivalentes', () => {
    expect(Termino.lista('Ferretería, ferreteria\nEPP; , ').map((t) => t.original)).toEqual([
      'Ferretería',
      'EPP',
    ]);
  });
});
