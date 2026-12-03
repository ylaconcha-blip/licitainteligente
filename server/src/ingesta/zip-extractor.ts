import { Injectable } from '@nestjs/common';
import { createWriteStream } from 'node:fs';
import { Transform, type TransformCallback } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import yauzl from 'yauzl';

/**
 * Codificación de los CSV de Datos Abiertos. Verificado con el zip real de 2025-11:
 * trae bytes 0x80–0x9F (comillas y guiones tipográficos de Windows), que latin-1 estricto rechaza.
 */
export const CODIFICACION_ORIGEN = 'windows-1252';

/** Convierte texto de una codificación de un byte a UTF-8, en streaming. */
class TranscodificadorUtf8 extends Transform {
  private readonly decoder: TextDecoder;

  constructor(codificacion: string) {
    super();
    this.decoder = new TextDecoder(codificacion);
  }

  override _transform(trozo: Buffer, _enc: BufferEncoding, listo: TransformCallback): void {
    listo(null, Buffer.from(this.decoder.decode(trozo, { stream: true }), 'utf8'));
  }

  override _flush(listo: TransformCallback): void {
    listo(null, Buffer.from(this.decoder.decode(), 'utf8'));
  }
}

/**
 * Extrae el primer CSV de un zip a un archivo UTF-8, en streaming
 * (los CSV pesan cientos de MB).
 */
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
            pipeline(
              lectura,
              new TranscodificadorUtf8(CODIFICACION_ORIGEN),
              createWriteStream(destino),
            )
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
