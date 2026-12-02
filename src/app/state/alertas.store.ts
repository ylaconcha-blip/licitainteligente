import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { Alerta } from '../domain/alerta';
import { EmpresasStore } from './empresas.store';

@Injectable({ providedIn: 'root' })
export class AlertasStore {
  private readonly storage = inject(StorageService);
  private readonly empresas = inject(EmpresasStore);

  private readonly _alertas = signal<readonly Alerta[]>(
    this.storage.read<Alerta[]>(StorageKeys.alertas, []),
  );
  readonly alertas = this._alertas.asReadonly();

  /** Alertas que aplican a la empresa activa. */
  readonly delaEmpresa = computed(() => {
    const id = this.empresas.activa().id;
    return this._alertas().filter((a) => !a.empresaId || a.empresaId === id);
  });

  agregar(a: Omit<Alerta, 'id' | 'empresaId'>): void {
    this._alertas.update((l) => [
      ...l,
      { ...a, id: Date.now(), empresaId: this.empresas.activa().id },
    ]);
    this.storage.write(StorageKeys.alertas, this._alertas());
  }

  eliminar(id: number): void {
    this._alertas.update((l) => l.filter((a) => a.id !== id));
    this.storage.write(StorageKeys.alertas, this._alertas());
  }

  /** ¿La oportunidad activa alguna alerta de la empresa activa? */
  coincide(
    nombre: string,
    score: number,
    monto: number,
    alertas: readonly Alerta[] = this.delaEmpresa(),
  ): boolean {
    const n = nombre.toLowerCase();
    return alertas.some(
      (a) =>
        (!a.keyword || n.includes(a.keyword.toLowerCase())) &&
        score >= a.scoreMinimo &&
        (!a.montoMinimo || monto >= a.montoMinimo) &&
        (!a.montoMaximo || monto <= a.montoMaximo),
    );
  }
}
