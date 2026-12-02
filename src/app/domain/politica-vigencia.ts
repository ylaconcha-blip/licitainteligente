import { Injectable } from '@angular/core';
import { Licitacion } from './licitacion';

const HOLGURA_MS = 12 * 3600 * 1000;

/** Decide si una licitación sigue abierta para ofertar. */
@Injectable({ providedIn: 'root' })
export class PoliticaVigencia {
  esVigente(l: Licitacion, ahora: Date = new Date()): boolean {
    // El listado trae CodigoEstado: solo 5 = Publicada.
    if (l.estado && !['5', '05', 'Publicada'].includes(l.estado.trim())) return false;
    if (l.fechaCierre) {
      const cierre = new Date(l.fechaCierre).getTime();
      if (!Number.isNaN(cierre) && cierre + HOLGURA_MS < ahora.getTime()) return false;
    }
    return l.diasCierre >= 0;
  }
}
