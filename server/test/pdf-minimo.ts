/** Genera un PDF válido de una página por texto, para pruebas (sin dependencias). */
export function pdfMinimo(paginas: readonly string[]): Buffer {
  const objetos: string[] = [];
  const n = paginas.length;
  const idsPagina = paginas.map((_, i) => 3 + i * 2);
  objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objetos[2] = `<< /Type /Pages /Kids [${idsPagina.map((id) => `${id} 0 R`).join(' ')}] /Count ${n} >>`;
  const idFuente = 3 + n * 2;
  paginas.forEach((texto, i) => {
    const id = idsPagina[i]!;
    const flujo = `BT /F1 7 Tf 20 700 Td (${texto.replace(/[()\\]/g, '\\$&')}) Tj ET`;
    objetos[id] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${id + 1} 0 R /Resources << /Font << /F1 ${idFuente} 0 R >> >> >>`;
    objetos[id + 1] =
      `<< /Length ${Buffer.byteLength(flujo, 'latin1')} >>\nstream\n${flujo}\nendstream`;
  });
  objetos[idFuente] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  let cuerpo = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let i = 1; i < objetos.length; i++) {
    offsets[i] = Buffer.byteLength(cuerpo, 'latin1');
    cuerpo += `${i} 0 obj\n${objetos[i]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(cuerpo, 'latin1');
  cuerpo += `xref\n0 ${objetos.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objetos.length; i++)
    cuerpo += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  cuerpo += `trailer\n<< /Size ${objetos.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(cuerpo, 'latin1');
}
