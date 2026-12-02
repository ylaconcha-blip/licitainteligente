import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONFIG } from './config/app-config';
import { StorageKeys } from './storage/storage-keys';
import { StorageService } from './storage/storage.service';

/** Credenciales y URLs que configura el usuario. Se guardan solo en este navegador. */
@Injectable({ providedIn: 'root' })
export class SettingsStore {
  private readonly storage = inject(StorageService);
  private readonly config = inject(APP_CONFIG);

  readonly ticketMp = signal(this.storage.readText(StorageKeys.ticketMp));
  readonly anthropicKey = signal(this.storage.readText(StorageKeys.anthropicKey));
  readonly proxyCompraAgil = signal(
    this.storage.readText(StorageKeys.proxyCompraAgil) || this.config.compraAgilProxyDefault,
  );

  /**
   * URL del servidor local de historial. Vacía = mismo origen (la app servida por el propio servidor).
   */
  readonly servidorLocal = signal(
    this.storage.readText(StorageKeys.servidorLocal) ||
      (location.port === '3000' ? '' : this.config.servidorLocalDefault),
  );

  readonly tieneTicket = computed(() => this.ticketMp().length > 0);
  readonly tieneAnthropic = computed(() => this.anthropicKey().length > 0);
  readonly ticketEnmascarado = computed(() => {
    const t = this.ticketMp();
    return t ? `${t.slice(0, 8)}…${t.slice(-4)}` : '';
  });

  setTicketMp(valor: string): void {
    this.ticketMp.set(valor.trim());
    this.storage.writeText(StorageKeys.ticketMp, valor.trim());
  }

  setAnthropicKey(valor: string): void {
    this.anthropicKey.set(valor.trim());
    this.storage.writeText(StorageKeys.anthropicKey, valor.trim());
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
