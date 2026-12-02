import { Injectable } from '@angular/core';
import { LegacyKey, StorageKey } from './storage-keys';

/**
 * Acceso tipado y tolerante a fallos a localStorage.
 * Nunca lanza: en modo privado o con el almacenamiento lleno devuelve el valor por defecto.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  read<T>(key: StorageKey | LegacyKey, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  readText(key: StorageKey | LegacyKey): string {
    try {
      return localStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  }

  write(key: StorageKey, value: unknown): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  writeText(key: StorageKey, value: string): void {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      /* almacenamiento no disponible: se ignora */
    }
  }

  remove(key: StorageKey): void {
    try {
      localStorage.removeItem(key);
    } catch {
      /* almacenamiento no disponible: se ignora */
    }
  }
}
