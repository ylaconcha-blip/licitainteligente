import { Injectable } from '@nestjs/common';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import yauzl from 'yauzl';

/** Extrae el primer CSV de un zip a un archivo, en streaming (los CSV pesan cientos de MB). */
@Injectable()
export class ZipExtractor {
  extraerPrimerCsv(rutaZip: string, destino: string): Promise<string> {
    return new Promise((resolver, rechazar) => {
      yauzl.open(rutaZip, { lazyEntries: true }, (errorZip, zip) => {
        if (errorZip) return rechazar(errorZip);
        zip.on('entry', (entrada: yauzl.Entry) => {
          if (!entrada.fileName.toLowerCase().endsWith('.csv')) return zip.readEntry();
          zip.openReadStream(entrada, (errorStream, lectura) => {
            if (errorStream) return rechazar(errorStream);
            pipeline(lectura, createWriteStream(destino))
              .then(() => {
                zip.close();
                resolver(entrada.fileName);
              })
              .catch(rechazar);
          });
        });
        zip.on('end', () => rechazar(new Error(`El zip ${rutaZip} no contiene un CSV`)));
        zip.on('error', rechazar);
        zip.readEntry();
      });
    });
  }
}
