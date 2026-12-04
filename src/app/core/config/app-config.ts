import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface AppConfig {
  /** false en la compilación estática: se ocultan Historial, Bases e IA. */
  readonly conServidor: boolean;
  readonly mercadoPublicoUrl: string;
  readonly compraAgilProxyDefault: string;
  /** Días consultados por fecha en el barrido de licitaciones. */
  readonly barridoDias: number;
  /** Licitaciones que muestra el Top. */
  readonly topLicitaciones: number;
  /** Tras el barrido se lee el detalle de las N mejores por título para puntuarlas mejor. */
  readonly detalleCandidatos: number;
  readonly pausaEntreLlamadasMs: number;
  /** Pausa entre lecturas de detalle no cacheadas. */
  readonly pausaDetalleMs: number;
  readonly cacheDetalleHoras: number;
  readonly compraAgilPaginasBarrido: number;
  readonly compraAgilReutilizarMin: number;
  /** Servidor local de historial cuando la app se abre desde otro origen (GitHub Pages, ng serve). */
  readonly servidorLocalDefault: string;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  conServidor: environment.conServidor,
  mercadoPublicoUrl: 'https://api.mercadopublico.cl/servicios/v1/Publico/licitaciones.json',
  compraAgilProxyDefault: 'https://compraagil-pro.netlify.app/.netlify/functions',
  barridoDias: 10,
  topLicitaciones: 10,
  detalleCandidatos: 30,
  pausaEntreLlamadasMs: 1500,
  pausaDetalleMs: 1200,
  cacheDetalleHoras: 12,
  compraAgilPaginasBarrido: 6,
  compraAgilReutilizarMin: 15,
  servidorLocalDefault: 'http://localhost:3000',
};

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_APP_CONFIG,
});
