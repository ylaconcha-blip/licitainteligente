import { EMPRESAS_INICIALES, Empresa } from './empresa';
import { listarCodigos } from './mapa-busqueda';
import { TESAURO } from './tesauro';

/** Dos prefijos ONU se pisan si uno cubre al otro (p. ej. "3911" y "39111504"). */
const sePisan = (a: string, b: string) => a.startsWith(b) || b.startsWith(a);

const codigosDe = (conceptos: Empresa['conceptos']) =>
  conceptos.flatMap((c) => listarCodigos(c.codigos));

describe('Tesauro', () => {
  it('los grupos no comparten ningún código ONU', () => {
    const grupos = TESAURO.map((g) => ({ nombre: g.nombre, codigos: codigosDe(g.conceptos) }));
    const choques: string[] = [];
    for (const [i, a] of grupos.entries()) {
      for (const b of grupos.slice(i + 1)) {
        for (const x of a.codigos) {
          for (const y of b.codigos) {
            if (sePisan(x, y)) choques.push(`${a.nombre} ${x} ↔ ${b.nombre} ${y}`);
          }
        }
      }
    }
    expect(choques).toEqual([]);
  });

  it('todos los códigos son prefijos de 2 a 8 dígitos', () => {
    const malos = codigosDe(TESAURO.flatMap((g) => g.conceptos)).filter(
      (c) => !/^\d{2,8}$/.test(c),
    );
    expect(malos).toEqual([]);
  });

  it('BRAUER no comparte códigos con los perfiles de OUTRO', () => {
    const empresa = (id: string) => EMPRESAS_INICIALES.find((e) => e.id === id)!;
    const brauer = codigosDe(empresa('brauer').conceptos);
    for (const id of ['outro', 'outro-amplio']) {
      const outro = codigosDe(empresa(id).conceptos);
      expect(brauer.filter((b) => outro.some((o) => sePisan(b, o)))).toEqual([]);
    }
  });
});
