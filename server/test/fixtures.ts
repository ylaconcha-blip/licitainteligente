import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import yazl from 'yazl';

const ENCABEZADO = [
  'Codigo',
  'Nombre',
  'Tipo',
  'ProcedenciaOC',
  'EsCompraAgil',
  'FechaEnvio',
  'TotalNetoOC',
  'CodigoLicitacion',
  'CodigoUnidadCompra',
  'RutUnidadCompra',
  'UnidadCompra',
  'CodigoOrganismoPublico',
  'OrganismoPublico',
  'sector',
  'RegionUnidadCompra',
  'CiudadUnidadCompra',
  'CodigoSucursal',
  'RutSucursal',
  'NombreProveedor',
  'ComunaProveedor',
  'RegionProveedor',
  'PromedioCalificacion',
  'CantidadEvaluacion',
  'IDItem',
  'NombreroductoGenerico',
  'RubroN1',
  'EspecificacionComprador',
  'EspecificacionProveedor',
  'cantidad',
  'UnidadMedida',
  'precioNeto',
  'totalLineaNeto',
];

export interface LineaPrueba {
  oc: string;
  organismo: [codigo: string, nombre: string];
  region: string;
  proveedor: [rut: string, nombre: string, calificacion: string];
  especificacion: string;
  cantidad: string;
  precio: string;
  agil?: boolean;
}

/** CSV con el formato real de Datos Abiertos: ";" y codificación de un byte (windows-1252), coma decimal. */
export function csvDatosAbiertos(lineas: readonly LineaPrueba[]): Buffer {
  const filas = lineas.map((l, i) =>
    [
      l.oc,
      `Compra ${l.oc}`,
      'SE',
      l.agil ? 'Compra Ágil' : 'Licitación Pública',
      l.agil ? 'Si' : 'No',
      '2026-10-15',
      l.precio,
      '',
      `U-${l.organismo[0]}`,
      '61.000.000-0',
      `Unidad ${l.organismo[1]}`,
      l.organismo[0],
      l.organismo[1],
      'Salud',
      l.region,
      'Ciudad',
      `S-${l.proveedor[0]}`,
      l.proveedor[0],
      l.proveedor[1],
      'Arica',
      'Región de Arica y Parinacota',
      l.proveedor[2],
      '7',
      String(i + 1),
      'Genérico',
      'Rubro',
      l.especificacion,
      '',
      l.cantidad,
      'Unidad',
      l.precio,
      l.precio,
    ].join(';'),
  );
  return Buffer.from([ENCABEZADO.join(';'), ...filas].join('\n'), 'latin1');
}

export function crearZip(destino: string, nombreCsv: string, contenido: Buffer): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const zip = new yazl.ZipFile();
    zip.addBuffer(contenido, nombreCsv);
    zip.end();
    const salida = zip.outputStream;
    import('node:fs').then(({ createWriteStream }) => {
      salida
        .pipe(createWriteStream(destino))
        .on('close', () => resolver())
        .on('error', rechazar);
    }, rechazar);
  });
}

export function carpetaTemporal(): { base: string; zips: string } {
  const base = mkdtempSync(join(tmpdir(), 'li-test-'));
  const zips = join(base, 'zips');
  mkdirSync(zips, { recursive: true });
  return { base, zips };
}

export function escribir(ruta: string, contenido: Buffer): void {
  writeFileSync(ruta, contenido);
}

export const LINEAS_OCTUBRE: readonly LineaPrueba[] = [
  {
    oc: '2467-131-AG26',
    organismo: ['100', 'Municipalidad de Chillán'],
    region: 'Región del Ñuble',
    proveedor: ['76.266.888-2', 'MOCAVA LTDA', '4,8'],
    especificacion: 'CLORO LIQUIDO BIDON 20 LT',
    cantidad: '10',
    precio: '12500',
    agil: true,
  },
  {
    oc: '2467-140-AG26',
    organismo: ['100', 'Municipalidad de Chillán'],
    region: 'Región del Ñuble',
    proveedor: ['76.266.888-2', 'MOCAVA LTDA', '4,8'],
    especificacion: 'Hipoclorito de sodio 20 litros',
    cantidad: '5',
    precio: '13500',
  },
  {
    oc: '1500-10-SE26',
    organismo: ['200', 'Hospital Regional'],
    region: 'Región de Arica y Parinacota',
    proveedor: ['76.111.111-1', 'Químicos Norte SpA', '5,0'],
    especificacion: 'CLORO LIQUIDO 20 L',
    cantidad: '3',
    precio: '11000',
  },
  {
    oc: '1500-11-SE26',
    organismo: ['200', 'Hospital Regional'],
    region: 'Región de Arica y Parinacota',
    proveedor: ['76.111.111-1', 'Químicos Norte SpA', '5,0'],
    especificacion: 'CLORO GEL 900 ML',
    cantidad: '30',
    precio: '1200',
  },
  {
    oc: '1500-12-SE26',
    organismo: ['200', 'Hospital Regional'],
    region: 'Región de Arica y Parinacota',
    proveedor: ['76.731.190-7', 'BRAUER SpA', '0'],
    especificacion: 'GUANTES NITRILO TALLA M',
    cantidad: '100',
    precio: '85,5',
  },
];
