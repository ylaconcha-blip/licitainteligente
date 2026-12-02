/**
 * Claves de localStorage de esta versión. Usan el prefijo `li2.` para no pisar
 * los datos de la versión anterior (v10), que comparte dominio en GitHub Pages.
 */
export const StorageKeys = {
  empresas: 'li2.empresas',
  empresaActiva: 'li2.empresaActiva',
  participaciones: 'li2.participaciones',
  alertas: 'li2.alertas',
  radar: 'li2.radar',
  ticketMp: 'li2.ticketMp',
  anthropicKey: 'li2.anthropicKey',
  cacheDetalle: 'li2.cacheDetalle',
  historialOcds: 'li2.historialOcds',
  historialCompraAgil: 'li2.historialCompraAgil',
  proxyCompraAgil: 'li2.proxyCompraAgil',
  regionCompraAgil: 'li2.regionCompraAgil',
  importacionLegada: 'li2.importacionLegada',
} as const;

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys];

/** Claves de la v10, solo para importar datos una vez. */
export const LegacyKeys = {
  empresas: 'licit_empresas',
  empresaActiva: 'licit_active_empresa',
  participaciones: 'licit_part',
  alertas: 'licit_alerts',
  radar: 'licit_radar',
  ticketMp: 'licit_mp_ticket',
  anthropicKey: 'licit_api_key',
  historialOcds: 'licit_hist_cache',
  historialCompraAgil: 'ca_cache',
  proxyCompraAgil: 'ca_proxy',
} as const;

export type LegacyKey = (typeof LegacyKeys)[keyof typeof LegacyKeys];
