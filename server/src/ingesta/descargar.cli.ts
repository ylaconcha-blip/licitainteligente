import { cargarConfig } from '../config/app-config.js';
import { descargarMes, mesesCompletos } from './descarga.js';

/** `npm run descargar -- 12`: baja los últimos N meses completos a la carpeta de zips. */
async function main(): Promise<void> {
  const n = Number(process.argv[2] ?? 12);
  if (!Number.isInteger(n) || n < 1 || n > 36) {
    console.error('Indica entre 1 y 36 meses: npm run descargar -- 12');
    process.exitCode = 1;
    return;
  }
  const { carpetaZips } = cargarConfig();
  console.log(`Descargando ${n} meses a ${carpetaZips} (cada uno pesa 80 a 110 MB)…`);
  for (const mes of mesesCompletos(n)) {
    const r = await descargarMes(mes, carpetaZips);
    const detalle = r.estado === 'error' ? r.error : `${r.megas.toFixed(0)} MB`;
    console.log(`${mes}: ${r.estado} (${detalle})`);
    if (r.estado === 'error') process.exitCode = 1;
  }
  console.log('Listo. Ahora carga los meses a la base con: npm run cargar');
}
await main();
