/** Formas crudas de la API de Licitaciones de Mercado Público (solo campos usados). */
export interface MpCompradorRaw {
  readonly NombreOrganismo?: string;
  readonly Nombre?: string;
  readonly RegionUnidad?: string;
  readonly ComunaUnidad?: string;
  readonly DireccionUnidad?: string;
  readonly RutUnidad?: string;
}

export interface MpItemRaw {
  readonly Correlativo?: number;
  readonly CodigoProducto?: number | string;
  readonly CodigoCategoria?: number | string;
  readonly Categoria?: string;
  readonly NombreProducto?: string;
  readonly Descripcion?: string;
  readonly Cantidad?: number;
  readonly UnidadMedida?: string;
  readonly Adjudicacion?: {
    readonly NombreProveedor?: string;
    readonly RutProveedor?: string;
    readonly MontoUnitario?: number;
  } | null;
}

export interface MpLicitacionRaw {
  readonly CodigoExterno?: string;
  readonly Nombre?: string;
  readonly NombreOrganismo?: string;
  readonly Comprador?: MpCompradorRaw;
  readonly RegionUnidad?: string;
  readonly MontoEstimado?: number | string;
  readonly Moneda?: string;
  readonly FechaCierre?: string;
  readonly Fechas?: {
    readonly FechaCierre?: string;
    /** Fecha final de preguntas. */
    readonly FechaFinal?: string;
    readonly FechaActoAperturaTecnica?: string;
    readonly FechaEstimadaAdjudicacion?: string;
  };
  readonly CodigoEstado?: number | string;
  /** Texto del estado en el detalle ("Publicada", "Cerrada", "Suspendida"…). */
  readonly Estado?: string;
  readonly Tipo?: string;
  readonly DiasCierreLicitacion?: number | string;
  readonly CantidadReclamos?: number | string;
  readonly TipoConvocatoria?: number | string;
  readonly TomaRazon?: number | string;
  readonly ExtensionPlazo?: number | string;
  readonly Adjudicacion?: {
    readonly NumeroOferentes?: number | string;
    readonly UrlActa?: string;
  } | null;
  readonly Modalidad?: number | string;
  readonly TiempoDuracionContrato?: number | string;
  readonly TipoDuracionContrato?: string;
  readonly EsRenovable?: number | string;
  readonly SubContratacion?: number | string;
  readonly NombreResponsableContrato?: string;
  readonly EmailResponsableContrato?: string;
  readonly FonoResponsableContrato?: string;
  readonly Descripcion?: string;
  readonly Items?: { readonly Cantidad?: number; readonly Listado?: readonly MpItemRaw[] };
}

export interface MpListadoResponse {
  readonly Cantidad?: number;
  readonly Listado?: readonly MpLicitacionRaw[];
}
