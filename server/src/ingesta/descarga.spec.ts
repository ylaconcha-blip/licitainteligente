import { createServer, type Server } from 'node:http';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { descargarMes, mesesCompletos } from './descarga.js';

describe('descarga de zips', () => {
  it('toma los meses completos anteriores al actual', () => {
    expect(mesesCompletos(3, new Date(2026, 11, 4))).toEqual(['2026-9', '2026-10', '2026-11']);
    expect(mesesCompletos(2, new Date(2026, 0, 15))).toEqual(['2025-11', '2025-12']);
  });

  describe('contra un servidor de prueba', () => {
    let servidor: Server;
    let base = '';
    beforeAll(async () => {
      servidor = createServer((req, res) => {
        if (req.url === '/2026-1.zip') res.end('contenido');
        else res.writeHead(404).end();
      });
      await new Promise<void>((r) => servidor.listen(0, '127.0.0.1', r));
      const direccion = servidor.address();
      base = `http://127.0.0.1:${typeof direccion === 'object' && direccion ? direccion.port : 0}`;
    });
    afterAll(() => new Promise<void>((r) => servidor.close(() => r())));

    it('descarga, no repite y no deja archivos a medias si falla', async () => {
      const carpeta = mkdtempSync(join(tmpdir(), 'zips-'));
      expect((await descargarMes('2026-1', carpeta, base)).estado).toBe('descargado');
      expect(readFileSync(join(carpeta, '2026-1.zip'), 'utf8')).toBe('contenido');
      expect((await descargarMes('2026-1', carpeta, base)).estado).toBe('ya-estaba');
      const fallo = await descargarMes('2026-2', carpeta, base);
      expect(fallo).toMatchObject({ estado: 'error', error: 'HTTP 404' });
      expect(existsSync(join(carpeta, '2026-2.zip.part'))).toBe(false);
    });
  });
});
