import { Injectable } from '@angular/core';

const MAX_PAGINAS = 60;
const MAX_CARACTERES = 15_000;

export interface TextoPdf {
  readonly texto: string;
  readonly paginasLeidas: number;
  readonly paginasTotales: number;
  /** true si se cortó el texto por el límite de caracteres o páginas. */
  readonly recortado: boolean;
}

/** Extrae texto de un PDF en el navegador (PDF.js se carga solo cuando se usa). */
@Injectable({ providedIn: 'root' })
export class PdfTextExtractor {
  async extraer(archivo: File): Promise<TextoPdf> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) })
      .promise;
    let texto = '';
    let paginasLeidas = 0;
    for (let i = 1; i <= Math.min(pdf.numPages, MAX_PAGINAS); i++) {
      const contenido = await (await pdf.getPage(i)).getTextContent();
      texto += contenido.items.map((x) => ('str' in x ? x.str : '')).join(' ') + '\n';
      paginasLeidas = i;
      if (texto.length >= MAX_CARACTERES) break;
    }
    return {
      texto: texto.trim().substring(0, MAX_CARACTERES),
      paginasLeidas,
      paginasTotales: pdf.numPages,
      recortado: paginasLeidas < pdf.numPages || texto.length > MAX_CARACTERES,
    };
  }
}
