/**
 * Claves de localStorage de esta versión. Usan el prefijo `li2.` para no pisar
 * los datos de la versión anterior (v10), que comparte dominio en GitHub Pages.
 */
export const StorageKeys = {
  empresas: 'li2.empresas',
  empresaActiva: 'li2.empresaActiva',
  guardadas: 'li2.guardadas',
  ticketMp: 'li2.ticketMp',
  cacheDetalle: 'li2.cacheDetalle',
  historialCompraAgil: 'li2.historialCompraAgil',
  proxyCompraAgil: 'li2.proxyCompraAgil',
  regionCompraAgil: 'li2.regionCompraAgil',
  servidorLocal: 'li2.servidorLocal',
  vistaFicha: 'li2.vistaFicha',
  importacionLegada: 'li2.importacionLegada',
} as const;

/**
 * Claves que ya no se usan y se borran al iniciar. La clave de Anthropic dejó de
 * guardarse en el navegador: ahora vive solo en el servidor (server/.env).
 */
export const ClavesObsoletas = {
  anthropicKey: 'li2.anthropicKey',
  participaciones: 'li2.participaciones',
} as const;

export type StorageKey =
  | (typeof StorageKeys)[keyof typeof StorageKeys]
  | (typeof ClavesObsoletas)[keyof typeof ClavesObsoletas];

/** Claves de la v10, solo para importar datos una vez. */
export const LegacyKeys = {
  empresas: 'licit_empresas',
  empresaActiva: 'licit_active_empresa',
  ticketMp: 'licit_mp_ticket',
  historialCompraAgil: 'ca_cache',
  proxyCompraAgil: 'ca_proxy',
} as const;

export type LegacyKey = (typeof LegacyKeys)[keyof typeof LegacyKeys];
