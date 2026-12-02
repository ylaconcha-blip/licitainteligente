import { Injectable } from '@angular/core';

const MAX_PAGINAS = 15;
const MAX_CARACTERES = 6000;

/** Extrae texto de un PDF en el navegador (PDF.js se carga solo cuando se usa). */
@Injectable({ providedIn: 'root' })
export class PdfTextExtractor {
  async extraer(archivo: File): Promise<string> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) })
      .promise;
    const partes: string[] = [];
    for (let i = 1; i <= Math.min(pdf.numPages, MAX_PAGINAS); i++) {
      const contenido = await (await pdf.getPage(i)).getTextContent();
      partes.push(contenido.items.map((x) => ('str' in x ? x.str : '')).join(' '));
    }
    return partes.join('\n').trim().substring(0, MAX_CARACTERES);
  }
}
