import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { Participacion } from '../domain/participacion';
import { EmpresasStore } from './empresas.store';

@Injectable({ providedIn: 'root' })
export class ParticipacionesStore {
  private readonly storage = inject(StorageService);
  private readonly empresas = inject(EmpresasStore);

  private readonly _lista = signal<readonly Participacion[]>(
    this.storage.read<Participacion[]>(StorageKeys.participaciones, []),
  );
  readonly todas = this._lista.asReadonly();

  readonly delaEmpresa = computed(() => {
    const nombre = this.empresas.activa().nombre;
    return this._lista().filter((p) => !p.empresaNombre || p.empresaNombre === nombre);
  });

  /** % de ganadas sobre las resueltas de la empresa activa; null si no hay resueltas. */
  readonly tasaExito = computed<number | null>(() => {
    const resueltas = this.delaEmpresa().filter((p) => p.resultado !== 'pending');
    if (!resueltas.length) return null;
    return Math.round(
      (resueltas.filter((p) => p.resultado === 'won').length / resueltas.length) * 100,
    );
  });

  registrar(p: Omit<Participacion, 'fecha' | 'empresaNombre'>): void {
    const nueva: Participacion = {
      ...p,
      fecha: new Date().toLocaleDateString('es-CL'),
      empresaNombre: this.empresas.activa().nombre,
    };
    this._lista.update((l) => [nueva, ...l]);
    this.storage.write(StorageKeys.participaciones, this._lista());
  }
}
