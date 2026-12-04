import { BadRequestException, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** Archivo subido, tal como llega del formulario. */
export interface ArchivoSubido {
  readonly nombre: string;
  readonly contenido: Buffer;
}

export interface DocumentoPdf {
  readonly tipo: 'pdf';
  readonly nombre: string;
  readonly contenido: Buffer;
  /** Texto de cada página (índice 0 = página 1). Vacío en páginas escaneadas. */
  readonly paginas: readonly string[];
  /** Sin texto extraíble: el modelo lo lee como imagen y las citas no se pueden verificar. */
  readonly escaneado: boolean;
}

export interface DocumentoPlanilla {
  readonly tipo: 'planilla';
  readonly nombre: string;
  /** Cada hoja por separado, fila por fila, sin perder celdas. */
  readonly texto: string;
}

export type Documento = DocumentoPdf | DocumentoPlanilla;

/** Mínimo de caracteres por página para considerar que un PDF tiene texto. */
const TEXTO_MINIMO_POR_PAGINA = 40;

@Injectable()
export class LectorDocumentos {
  async leer(archivos: readonly ArchivoSubido[]): Promise<Documento[]> {
    if (!archivos.length) throw new BadRequestException('Sube al menos un archivo de bases.');
    return Promise.all(archivos.map((a) => this.leerUno(a)));
  }

  private leerUno(a: ArchivoSubido): Promise<Documento> {
    const nombre = a.nombre.toLowerCase();
    if (nombre.endsWith('.pdf')) return this.leerPdf(a);
    if (nombre.endsWith('.xlsx')) return this.leerPlanilla(a);
    throw new BadRequestException(
      `«${a.nombre}»: por ahora se leen PDF y Excel (.xlsx). Guarda los Word y .xls como PDF o .xlsx.`,
    );
  }

  private async leerPdf(a: ArchivoSubido): Promise<DocumentoPdf> {
    const tarea = getDocument({ data: new Uint8Array(a.contenido), useSystemFonts: true });
    let doc;
    try {
      doc = await tarea.promise;
    } catch {
      throw new BadRequestException(`«${a.nombre}» no es un PDF válido o está protegido.`);
    }
    const paginas: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const contenido = await (await doc.getPage(i)).getTextContent();
      paginas.push(
        contenido.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      );
    }
    await tarea.destroy();
    const conTexto = paginas.filter((p) => p.length >= TEXTO_MINIMO_POR_PAGINA).length;
    return {
      tipo: 'pdf',
      nombre: a.nombre,
      contenido: a.contenido,
      paginas,
      escaneado: conTexto < paginas.length / 2,
    };
  }

  private async leerPlanilla(a: ArchivoSubido): Promise<DocumentoPlanilla> {
    const libro = new ExcelJS.Workbook();
    try {
      await libro.xlsx.load(a.contenido as unknown as ArrayBuffer);
    } catch {
      throw new BadRequestException(`«${a.nombre}» no es un Excel .xlsx válido.`);
    }
    const partes: string[] = [];
    libro.eachSheet((hoja) => {
      partes.push(`### Hoja «${hoja.name}»`);
      hoja.eachRow({ includeEmpty: false }, (fila, n) => {
        const celdas: string[] = [];
        fila.eachCell({ includeEmpty: false }, (celda) => {
          const valor = celda.text.replace(/\s+/g, ' ').trim();
          if (valor) celdas.push(`${celda.address}: ${valor}`);
        });
        if (celdas.length) partes.push(`Fila ${n} | ${celdas.join(' | ')}`);
      });
    });
    return { tipo: 'planilla', nombre: a.nombre, texto: partes.join('\n') };
  }
}
