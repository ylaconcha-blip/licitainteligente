/**
 * Columnas del CSV mensual de órdenes de compra de Datos Abiertos ChileCompra
 * (separador ";", windows-1252; se convierte a UTF-8 al extraer) y su nombre en la base.
 * Columnas faltantes en un mes se cargan como NULL.
 */
export type MapaColumnas = Readonly<Record<string, string>>;

export const COLUMNAS_LINEA: MapaColumnas = {
  Codigo: 'codigo_oc',
  IDItem: 'id_item',
  codigoCategoria: 'codigo_categoria',
  Categoria: 'categoria',
  codigoProductoONU: 'codigo_producto_onu',
  NombreroductoGenerico: 'producto_generico',
  RubroN1: 'rubro_n1',
  RubroN2: 'rubro_n2',
  RubroN3: 'rubro_n3',
  EspecificacionComprador: 'especificacion_comprador',
  EspecificacionProveedor: 'especificacion_proveedor',
  cantidad: 'cantidad',
  UnidadMedida: 'unidad_medida',
  monedaItem: 'moneda_item',
  precioNeto: 'precio_neto',
  totalCargos: 'total_cargos',
  totalDescuentos: 'total_descuentos',
  totalImpuestos: 'total_impuestos',
  totalLineaNeto: 'total_linea_neto',
  // Copias desde la orden para filtrar sin joins.
  CodigoOrganismoPublico: 'codigo_organismo',
  CodigoUnidadCompra: 'codigo_unidad',
  RegionUnidadCompra: 'region_unidad',
  CodigoSucursal: 'codigo_sucursal',
  RutSucursal: 'rut_proveedor',
  FechaEnvio: 'fecha_envio',
  EsCompraAgil: 'es_compra_agil',
  ProcedenciaOC: 'procedencia',
};

export const COLUMNAS_ORDEN: MapaColumnas = {
  Codigo: 'codigo_oc',
  Link: 'link',
  Nombre: 'nombre',
  'Descripcion/Obervaciones': 'descripcion',
  Tipo: 'tipo',
  ProcedenciaOC: 'procedencia',
  EsTratoDirecto: 'es_trato_directo',
  EsCompraAgil: 'es_compra_agil',
  DescripcionTipoOC: 'tipo_oc',
  Estado: 'estado',
  FechaCreacion: 'fecha_creacion',
  FechaEnvio: 'fecha_envio',
  FechaAceptacion: 'fecha_aceptacion',
  MontoTotalOC: 'monto_total',
  TipoMonedaOC: 'moneda',
  MontoTotalOC_PesosChilenos: 'monto_total_clp',
  Impuestos: 'impuestos',
  Descuentos: 'descuentos',
  Cargos: 'cargos',
  TotalNetoOC: 'total_neto',
  CodigoUnidadCompra: 'codigo_unidad',
  CodigoOrganismoPublico: 'codigo_organismo',
  CodigoSucursal: 'codigo_sucursal',
  RutSucursal: 'rut_proveedor',
  CodigoLicitacion: 'codigo_licitacion',
  Codigo_ConvenioMarco: 'codigo_convenio_marco',
  RegionUnidadCompra: 'region_unidad',
  CiudadUnidadCompra: 'ciudad_unidad',
  'Forma de Pago': 'forma_pago',
};

export const COLUMNAS_PROVEEDOR: MapaColumnas = {
  CodigoSucursal: 'codigo_sucursal',
  RutSucursal: 'rut_proveedor',
  Sucursal: 'sucursal',
  CodigoProveedor: 'codigo_proveedor',
  NombreProveedor: 'nombre_proveedor',
  ActividadProveedor: 'actividad_proveedor',
  ComunaProveedor: 'comuna_proveedor',
  RegionProveedor: 'region_proveedor',
  PromedioCalificacion: 'calificacion',
  CantidadEvaluacion: 'cantidad_evaluaciones',
};

export const COLUMNAS_UNIDAD: MapaColumnas = {
  CodigoUnidadCompra: 'codigo_unidad',
  RutUnidadCompra: 'rut_unidad',
  UnidadCompra: 'unidad_compra',
  CodigoOrganismoPublico: 'codigo_organismo',
  CiudadUnidadCompra: 'ciudad_unidad',
  RegionUnidadCompra: 'region_unidad',
};

export const COLUMNAS_ORGANISMO: MapaColumnas = {
  CodigoOrganismoPublico: 'codigo_organismo',
  OrganismoPublico: 'organismo',
  sector: 'sector',
};

/** Columnas que se guardan como número (el CSV usa coma decimal). */
export const NUMERICAS: ReadonlySet<string> = new Set([
  'cantidad',
  'precio_neto',
  'total_cargos',
  'total_descuentos',
  'total_impuestos',
  'total_linea_neto',
  'monto_total',
  'monto_total_clp',
  'impuestos',
  'descuentos',
  'cargos',
  'total_neto',
  'calificacion',
  'cantidad_evaluaciones',
]);
