import { IngestaService } from './ingesta.service.js';

describe('IngestaService.mesDesdeNombre', () => {
  it.each([
    ['2026-10.zip', '2026-10'],
    ['2026-3.zip', '2026-03'],
    ['OC_2026_11.zip', '2026-11'],
    ['ordenes 2025-12 (1).zip', '2025-12'],
  ])('%s → %s', (nombre, mes) => {
    expect(IngestaService.mesDesdeNombre(nombre)).toBe(mes);
  });

  it.each(['datos.zip', '2026-13.zip', '2026-123.zip'])('rechaza %s', (nombre) => {
    expect(IngestaService.mesDesdeNombre(nombre)).toBeNull();
  });
});
