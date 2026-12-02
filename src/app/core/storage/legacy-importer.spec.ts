import { TestBed } from '@angular/core/testing';
import { LegacyImporter } from './legacy-importer';
import { LegacyKeys, StorageKeys } from './storage-keys';

describe('LegacyImporter', () => {
  beforeEach(() => localStorage.clear());

  it('importa empresas y alertas de la v10 una sola vez y corrige OUTRO SpA', () => {
    localStorage.setItem(
      LegacyKeys.empresas,
      JSON.stringify([
        { id: 'outro', nombre: 'OUTRO SpA', exp: 7, montoMax: 1, keywords: 'video' },
      ]),
    );
    localStorage.setItem(
      LegacyKeys.alertas,
      JSON.stringify([{ id: 1, kw: 'EPP', score: 40, empresa: 'outro' }]),
    );
    localStorage.setItem(LegacyKeys.ticketMp, 'TICKET');

    TestBed.inject(LegacyImporter).importarSiCorresponde();

    const empresas = JSON.parse(localStorage.getItem(StorageKeys.empresas)!);
    expect(empresas[0]).toMatchObject({
      nombre: 'OUTRO S.A.C.',
      experienciaAnios: 7,
      keywords: 'video',
    });
    expect(JSON.parse(localStorage.getItem(StorageKeys.alertas)!)[0]).toMatchObject({
      keyword: 'EPP',
      scoreMinimo: 40,
      empresaId: 'outro',
    });
    expect(localStorage.getItem(StorageKeys.ticketMp)).toBe('TICKET');
    // No toca las claves antiguas
    expect(localStorage.getItem(LegacyKeys.empresas)).toContain('OUTRO SpA');
  });

  it('no vuelve a importar', () => {
    TestBed.inject(LegacyImporter).importarSiCorresponde();
    localStorage.setItem(LegacyKeys.ticketMp, 'NUEVO');
    TestBed.inject(LegacyImporter).importarSiCorresponde();
    expect(localStorage.getItem(StorageKeys.ticketMp)).toBeNull();
  });
});
