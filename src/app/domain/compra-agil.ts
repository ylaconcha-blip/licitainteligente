/** Compra Ágil tal como la entrega el listado de la API v2 (campos usados). */
export interface CompraAgil {
  readonly codigo: string;
  readonly nombre: string;
  readonly organismo: string;
  readonly region: string;
  readonly montoDisponible: number;
  readonly fechaCierre: string;
  readonly fechaPublicacion: string;
  readonly ofertasRecibidas: number;
}

export interface CompraAgilDetalle {
  readonly descripcion: string;
  readonly organismo: string;
  readonly montoDisponible: number;
  readonly fechaCierre: string;
  readonly plazoEntregaDias: number | null;
  readonly productos: readonly ProductoSolicitado[];
  readonly cotizaciones: readonly Cotizacion[];
}

export interface ProductoSolicitado {
  readonly nombre: string;
  readonly cantidad: number | null;
  readonly unidad: string;
}

export interface Cotizacion {
  readonly razonSocial: string;
  readonly rut: string;
  readonly esEmt: boolean;
  readonly monto: number;
  readonly ganadora: boolean;
}

/** Adjudicación guardada en el historial local (🟢 datos reales). */
export interface AdjudicacionCompraAgil {
  readonly codigo: string;
  readonly nombre: string;
  readonly keywords: readonly string[];
  readonly organismo: string;
  readonly region: string;
  readonly montoDisponible: number;
  readonly oferentes: number;
  readonly ganador: string;
  readonly rutGanador: string;
  readonly ganadorEsEmt: boolean;
  readonly montoGanador: number;
  readonly fecha: string;
  readonly productos: readonly ProductoSolicitado[];
  readonly cotizaciones: readonly Cotizacion[];
}

export interface Competidor {
  readonly nombre: string;
  readonly rut: string;
  readonly adjudicaciones: number;
  readonly montoTotal: number;
  readonly esEmt: boolean;
  readonly organismos: number;
}

export interface PreciosReferencia {
  readonly muestras: number;
  readonly minimo: number;
  readonly mediana: number;
  readonly promedio: number;
  readonly maximo: number;
  readonly adjudicadoSobrePresupuesto: number | null;
  readonly oferentesPromedio: number | null;
  readonly dispersion: number | null;
  readonly topProductos: readonly { nombre: string; veces: number }[];
}

export const REGIONES: Readonly<Record<number, string>> = {
  1: 'Tarapacá',
  2: 'Antofagasta',
  3: 'Atacama',
  4: 'Coquimbo',
  5: 'Valparaíso',
  6: "O'Higgins",
  7: 'Maule',
  8: 'Biobío',
  9: 'Araucanía',
  10: 'Los Lagos',
  11: 'Aysén',
  12: 'Magallanes',
  13: 'Metropolitana',
  14: 'Los Ríos',
  15: 'Arica y Parinacota',
  16: 'Ñuble',
};
