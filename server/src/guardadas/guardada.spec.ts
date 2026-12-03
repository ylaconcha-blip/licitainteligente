import { fusionarGuardadas, type Guardada } from './guardada.js';

const g = (id: string, actualizadoEn: string, nota = ''): Guardada => ({
  id,
  tipo: 'licitacion',
  codigo: id,
  nombre: id,
  organismo: '',
  region: '',
  monto: 0,
  empresaRut: '',
  empresaNombre: '',
  fechaCierre: '',
  fechaPreguntas: '',
  link: '',
  estado: 'por-revisar',
  nota,
  estadoMp: '',
  cambios: [],
  guardadaEn: actualizadoEn,
  actualizadoEn,
  eliminada: false,
});

describe('fusionarGuardadas', () => {
  it('une por id y gana el cambio más reciente', () => {
    const servidor = [g('A', '2026-12-01T10:00:00Z', 'vieja'), g('B', '2026-12-01T10:00:00Z')];
    const navegador = [g('A', '2026-12-02T10:00:00Z', 'nueva'), g('C', '2026-12-02T10:00:00Z')];
    const r = fusionarGuardadas(servidor, navegador);
    expect(r.map((x) => x.id).sort()).toEqual(['A', 'B', 'C']);
    expect(r.find((x) => x.id === 'A')?.nota).toBe('nueva');
  });

  it('no pisa un cambio nuevo con uno viejo', () => {
    const r = fusionarGuardadas(
      [g('A', '2026-12-03T10:00:00Z', 'nueva')],
      [g('A', '2026-12-01T10:00:00Z', 'vieja')],
    );
    expect(r[0]?.nota).toBe('nueva');
  });
});
