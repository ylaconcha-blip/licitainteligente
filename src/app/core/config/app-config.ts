import { InjectionToken } from '@angular/core';

export interface AppConfig {
  readonly mercadoPublicoUrl: string;
  readonly ocdsUrl: string;
  readonly anthropicUrl: string;
  readonly anthropicModel: string;
  readonly compraAgilProxyDefault: string;
  /** Días consultados por fecha en el barrido de licitaciones. */
  readonly barridoDias: number;
  /** Una licitación es "recién publicada" si apareció en los últimos N días. */
  readonly diasRecientes: number;
  readonly topVigentes: number;
  readonly topRecientes: number;
  readonly pausaEntreLlamadasMs: number;
  readonly cacheDetalleHoras: number;
  readonly compraAgilPaginasBarrido: number;
  readonly compraAgilReutilizarMin: number;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  mercadoPublicoUrl: 'https://api.mercadopublico.cl/servicios/v1/Publico/licitaciones.json',
  ocdsUrl: 'https://apis.mercadopublico.cl/OCDS/data/award',
  anthropicUrl: 'https://api.anthropic.com/v1/messages',
  anthropicModel: 'claude-haiku-4-5-20251001',
  compraAgilProxyDefault: 'https://compraagil-pro.netlify.app/.netlify/functions',
  barridoDias: 10,
  diasRecientes: 3,
  topVigentes: 5,
  topRecientes: 10,
  pausaEntreLlamadasMs: 1500,
  cacheDetalleHoras: 12,
  compraAgilPaginasBarrido: 6,
  compraAgilReutilizarMin: 15,
};

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_APP_CONFIG,
});
