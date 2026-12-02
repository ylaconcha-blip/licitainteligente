/** Respuestas del servidor local de historial (🟢 órdenes de compra reales, Datos Abiertos ChileCompra). */

export interface EstadoBaseHistorial {
  readonly meses: readonly string[];
  readonly lineas: number;
  readonly ordenes: number;
  readonly proveedores: number;
}

export interface ZipDisponible {
  readonly archivo: string;
  readonly mes: string;
  readonly cargado: boolean;
}

export interface EstadoIngesta {
  readonly carpetaZips: string;
  readonly mesesCargados: readonly string[];
  readonly zips: readonly ZipDisponible[];
  readonly enCurso: { readonly mes: string; readonly paso: string } | null;
  readonly ultimoError: string | null;
  readonly ultimosResultados: readonly {
    readonly mes: string;
    readonly lineas: number;
    readonly ordenes: number;
  }[];
}

export interface FiltroProducto {
  readonly incluye: string;
  readonly requiere?: string;
  readonly excluye?: string;
  readonly region?: string;
  readonly organismo?: string;
  readonly precioMin?: number;
  readonly precioMax?: number;
  readonly meses?: number;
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

export interface ResultadoProducto {
  readonly meses: readonly string[];
  readonly estadistica: {
    readonly lineas: number;
    readonly ordenes: number;
    readonly mediana: number | null;
    readonly p25: number | null;
    readonly p75: number | null;
    readonly minimo: number | null;
    readonly maximo: number | null;
  };
  readonly muestra: 'suficiente' | 'referencial';
  readonly porRegion: readonly {
    readonly region: string;
    readonly lineas: number;
    readonly mediana: number | null;
  }[];
  readonly proveedores: readonly ResumenProveedor[];
  readonly lineas: readonly LineaCompra[];
}

export interface DatosProveedor {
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
