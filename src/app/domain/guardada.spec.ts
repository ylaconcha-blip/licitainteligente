import { EMPRESAS_INICIALES } from './empresa';
import { fusionarGuardadas, guardadaDesdeLicitacion, idGuardada, urgencia } from './guardada';
import { MapeadorLicitacion } from './mapeador-licitacion';

describe('guardada', () => {
  const ahora = new Date('2026-12-03T12:00:00');
  const outro = EMPRESAS_INICIALES[0]!;
  const lic = new MapeadorLicitacion().desdeListado(
    { CodigoExterno: '123-4-LE26', Nombre: 'Video', FechaCierre: '2026-12-05T15:00:00' },
    0,
  );

  it('semáforo por cierre', () => {
    expect(urgencia({ fechaCierre: '2026-12-02T12:00:00' }, ahora)).toBe('cerrada');
    expect(urgencia({ fechaCierre: '2026-12-04T12:00:00' }, ahora)).toBe('urgente');
    expect(urgencia({ fechaCierre: '2026-12-09T12:00:00' }, ahora)).toBe('pronto');
    expect(urgencia({ fechaCierre: '2026-12-20T12:00:00' }, ahora)).toBe('normal');
    expect(urgencia({ fechaCierre: '' }, ahora)).toBe('sin-fecha');
  });

  it('se crea desde una licitación con link y empresa', () => {
    const g = guardadaDesdeLicitacion(lic, outro, ahora);
    expect(g.id).toBe(idGuardada('licitacion', '123-4-LE26'));
    expect(g.empresaRut).toBe(outro.rut);
    expect(g.link).toContain('idlicitacion=123-4-LE26');
    expect(g.estado).toBe('por-revisar');
  });

  it('al fusionar gana el cambio más reciente', () => {
    const vieja = guardadaDesdeLicitacion(lic, outro, ahora);
    const nueva = { ...vieja, nota: 'cotizar', actualizadoEn: '2026-12-04T00:00:00.000Z' };
    expect(fusionarGuardadas([nueva], [vieja])[0]?.nota).toBe('cotizar');
    expect(fusionarGuardadas([vieja], [nueva])[0]?.nota).toBe('cotizar');
  });
});
