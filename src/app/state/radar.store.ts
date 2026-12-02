import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { EntradaRadar } from '../domain/participacion';

/** Organismos evaluados manualmente en Radar de Riesgo. */
@Injectable({ providedIn: 'root' })
export class RadarStore {
  private readonly storage = inject(StorageService);
  private readonly _entradas = signal<readonly EntradaRadar[]>(
    this.storage.read<EntradaRadar[]>(StorageKeys.radar, []),
  );

  readonly entradas = computed(() => [...this._entradas()].sort((a, b) => b.score - a.score));
  readonly criticos = computed(() => this._entradas().filter((e) => e.score >= 51).length);

  registrar(organismo: string, score: number): void {
    const hora = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    this._entradas.update((l) => [
      ...l.filter((e) => e.organismo !== organismo),
      { organismo, score, hora },
    ]);
    this.storage.write(StorageKeys.radar, this._entradas());
  }

  scoreDe(organismo: string): number | null {
    return this._entradas().find((e) => e.organismo === organismo)?.score ?? null;
  }
}
