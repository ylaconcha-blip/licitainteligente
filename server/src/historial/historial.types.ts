/** Tipos de respuesta del historial. Nunca se devuelven filas crudas de la base. */

export interface Estadistica {
  readonly lineas: number;
  readonly ordenes: number;
  readonly mediana: number | null;
  readonly p25: number | null;
  readonly p75: number | null;
  readonly minimo: number | null;
  readonly maximo: number | null;
}

export interface ResumenProveedor {
  readonly rut: string;
  readonly nombre: string;
  readonly comuna: string | null;
  readonly region: string | null;
  readonly calificacion: number | null;
  readonly evaluaciones: number | null;
  readonly ordenes: number;
  readonly lineas: number;
  readonly montoNeto: number;
  readonly precioMediano: number | null;
  readonly organismos: number;
  readonly porcentajeCompraAgil: number;
}

export interface LineaCompra {
  readonly mes: string;
  readonly codigoOc: string;
  readonly fecha: string | null;
  readonly organismo: string | null;
  readonly region: string | null;
  readonly rutProveedor: string | null;
  readonly proveedor: string | null;
  readonly especificacion: string;
  readonly cantidad: number | null;
  readonly unidad: string | null;
  readonly precioNeto: number | null;
  readonly totalNeto: number | null;
  readonly compraAgil: boolean;
  readonly procedencia: string | null;
}

export interface PrecioPorRegion {
  readonly region: string;
  readonly lineas: number;
  readonly mediana: number | null;
}

export interface ResultadoProducto {
  readonly meses: readonly string[];
  readonly estadistica: Estadistica;
  /** "referencial" con menos de 3 órdenes (regla del Módulo 2). */
  readonly muestra: 'suficiente' | 'referencial';
  readonly porRegion: readonly PrecioPorRegion[];
  readonly proveedores: readonly ResumenProveedor[];
  readonly lineas: readonly LineaCompra[];
}

export interface FichaProveedor {
  readonly proveedor: ResumenProveedor | null;
  readonly porMes: readonly {
    readonly mes: string;
    readonly ordenes: number;
    readonly montoNeto: number;
  }[];
  readonly organismos: readonly {
    readonly organismo: string;
    readonly ordenes: number;
    readonly montoNeto: number;
  }[];
  readonly ultimasLineas: readonly LineaCompra[];
}

export interface OrganismoEncontrado {
  readonly codigo: string;
  readonly nombre: string;
  readonly sector: string | null;
}

export interface EstadoBase {
  readonly meses: readonly string[];
  readonly lineas: number;
  readonly ordenes: number;
  readonly proveedores: number;
}
