import { AnalizadorRiesgo, DatosRiesgo } from './analizador-riesgo';

describe('AnalizadorRiesgo', () => {
  const analizador = new AnalizadorRiesgo();
  const base: DatosRiesgo = {
    reclamos: 0,
    diasCierre: 20,
    tipo: 'LE',
    convocatoria: 1,
    oferentes: 0,
  };

  it('da 0 sin señales', () => {
    expect(analizador.analizar(base)).toEqual({ score: 0, senales: [] });
  });

  it('suma reclamos con tope de 30', () => {
    expect(analizador.analizar({ ...base, reclamos: 5 }).score).toBe(30);
  });

  it('marca plazo corto en licitaciones largas', () => {
    const r = analizador.analizar({ ...base, diasCierre: 4, tipo: 'LP' });
    expect(r.score).toBe(25);
    expect(r.senales).toContain('Plazo 4d');
  });

  it('marca plazo crítico en otros tipos', () => {
    expect(analizador.analizar({ ...base, diasCierre: 2, tipo: 'L1' }).score).toBe(30);
  });

  it('detecta concentración de ítems en un proveedor', () => {
    const r = analizador.analizar({ ...base, rutsAdjudicados: ['1-9', '1-9', '1-9'] });
    expect(r.senales).toContain('Todos ítems mismo proveedor');
  });

  it('resta por toma de razón y nunca baja de 0', () => {
    expect(analizador.analizar({ ...base, tomaRazon: 1 }).score).toBe(0);
  });

  it('nunca supera 100', () => {
    const r = analizador.analizar({
      reclamos: 9,
      diasCierre: 2,
      tipo: 'LP',
      convocatoria: 0,
      oferentes: 1,
      extensionPlazo: 1,
      rutsAdjudicados: ['a', 'a', 'a'],
    });
    expect(r.score).toBe(100);
  });
});
