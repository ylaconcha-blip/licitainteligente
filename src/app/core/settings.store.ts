import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONFIG } from './config/app-config';
import { ClavesObsoletas, StorageKeys } from './storage/storage-keys';
import { StorageService } from './storage/storage.service';

/** Dónde se abre la ficha de una licitación: al lado de la lista o bajo su tarjeta. */
export type VistaFicha = 'lateral' | 'en-lista';

/**
 * Ticket MP y URLs que configura el usuario, guardados en este navegador.
 * La clave de Anthropic no pasa por aquí: vive solo en el servidor.
 */
@Injectable({ providedIn: 'root' })
export class SettingsStore {
  private readonly storage = inject(StorageService);
  private readonly config = inject(APP_CONFIG);

  readonly ticketMp = signal(this.storage.readText(StorageKeys.ticketMp));
  readonly proxyCompraAgil = signal(
    this.storage.readText(StorageKeys.proxyCompraAgil) || this.config.compraAgilProxyDefault,
  );

  /**
   * URL del servidor. Vacía = mismo origen: la app la sirve el propio servidor (tu Mac o
   * el servidor remoto). Solo GitHub Pages y `ng serve` (puerto 4200) apuntan a otro lado.
   */
  readonly servidorLocal = signal(
    this.storage.readText(StorageKeys.servidorLocal) ||
      (location.hostname.endsWith('github.io') || location.port === '4200'
        ? this.config.servidorLocalDefault
        : ''),
  );

  /** Preferencia de este navegador; en pantallas angostas la ficha siempre va en la lista. */
  readonly vistaFicha = signal<VistaFicha>(
    this.storage.readText(StorageKeys.vistaFicha) === 'en-lista' ? 'en-lista' : 'lateral',
  );

  constructor() {
    for (const clave of Object.values(ClavesObsoletas)) this.storage.remove(clave);
  }

  readonly tieneTicket = computed(() => this.ticketMp().length > 0);
  readonly ticketEnmascarado = computed(() => {
    const t = this.ticketMp();
    return t ? `${t.slice(0, 8)}…${t.slice(-4)}` : '';
  });

  setTicketMp(valor: string): void {
    this.ticketMp.set(valor.trim());
    this.storage.writeText(StorageKeys.ticketMp, valor.trim());
  }

  setVistaFicha(vista: VistaFicha): void {
    this.vistaFicha.set(vista);
    this.storage.writeText(StorageKeys.vistaFicha, vista === 'lateral' ? '' : vista);
  }

  setServidorLocal(valor: string): void {
    const url = valor.trim().replace(/\/+$/, '');
    this.servidorLocal.set(url);
    this.storage.writeText(StorageKeys.servidorLocal, url);
  }

  setProxyCompraAgil(valor: string): void {
    const url = valor.trim().replace(/\/+$/, '') || this.config.compraAgilProxyDefault;
    this.proxyCompraAgil.set(url);
    this.storage.writeText(
      StorageKeys.proxyCompraAgil,
      url === this.config.compraAgilProxyDefault ? '' : url,
    );
  }
}
