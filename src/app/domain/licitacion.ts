/** Licitación normalizada. Los campos vienen solo de la API de Mercado Público (🟢 dato real). */
export interface Licitacion {
  readonly codigo: string;
  readonly nombre: string;
  readonly organismo: string;
  readonly region: string;
  readonly comuna: string;
  /** CodigoEstado de MP. 5 = Publicada. */
  readonly estado: string;
  readonly tipo: string;
  readonly montoEstimado: number;
  readonly moneda: string;
  readonly fechaCierre: string;
  readonly diasCierre: number;
  readonly reclamos: number;
  /** 0 = cerrada, 1 = abierta, null = sin dato. */
  readonly convocatoria: number | null;
  readonly tomaRazon: number | null;
  readonly extensionPlazo: number | null;
  readonly oferentes: number;
  readonly actaUrl: string;
  readonly descripcion: string;
  /** Días desde que apareció en el listado por fecha (0 = hoy). null = anterior a la ventana. */
  readonly diasPublicada: number | null;
  /** Datos extendidos; solo existen tras consultar el detalle por código. */
  readonly detalle: LicitacionDetalle | null;
}

export interface LicitacionDetalle {
  readonly direccion: string;
  readonly rutOrganismo: string;
  readonly modalidadPago: string;
  readonly duracion: string;
  readonly renovable: number | null;
  readonly subcontratacion: number | null;
  readonly responsableContrato: string;
  readonly emailContrato: string;
  readonly fonoContrato: string;
  readonly fechaFinalPreguntas: string;
  readonly fechaAperturaTecnica: string;
  readonly fechaAdjudicacionEstimada: string;
  readonly items: readonly ItemLicitacion[];
}

export interface ItemLicitacion {
  readonly correlativo: number | null;
  /** Código de producto ONU (UNSPSC, 8 dígitos). */
  readonly codigoProducto: string;
  readonly categoria: string;
  readonly producto: string;
  /** Especificación del comprador para el ítem. */
  readonly especificacion: string;
  readonly cantidad: number | null;
  readonly unidad: string;
  readonly proveedorAdjudicado: string;
  readonly rutProveedor: string;
  readonly montoUnitario: number | null;
}

/** Licitación con la capa de análisis (🟡) calculada para una empresa. */
export interface LicitacionAnalizada extends Licitacion {
  /** Afinidad con el perfil de la empresa (0 = nada calza). Sirve para ordenar, no predice adjudicación. */
  readonly score: number;
  /** Conceptos del mapa de búsqueda que calzaron. */
  readonly conceptos: readonly string[];
  /** Por qué calzó, para afinar el perfil. */
  readonly motivos: readonly string[];
  /** Término de exclusión que la sacó del Top, si hubo. */
  readonly excluidaPor: string | null;
}
