import { Injectable } from '@angular/core';
import { ResultadoRiesgo } from './licitacion';

/** Datos mínimos para calcular riesgo; permite evaluar también entradas manuales. */
export interface DatosRiesgo {
  readonly reclamos: number;
  readonly diasCierre: number;
  readonly tipo: string;
  readonly convocatoria: number | null;
  readonly oferentes: number;
  readonly extensionPlazo?: number | null;
  readonly tomaRazon?: number | null;
  readonly rutsAdjudicados?: readonly string[];
}

const TIPOS_PLAZO_LARGO = ['LE', 'LP', 'LQ', 'LR'];

/** 🟡 Índice de riesgo 0–100 calculado solo con datos duros de la API. */
@Injectable({ providedIn: 'root' })
export class AnalizadorRiesgo {
  analizar(d: DatosRiesgo): ResultadoRiesgo {
    let score = 0;
    const senales: string[] = [];

    if (d.reclamos > 0) {
      score += Math.min(30, d.reclamos * 10);
      senales.push(`${d.reclamos} reclamo(s)`);
    }
    if (d.diasCierre > 0 && d.diasCierre <= 5 && TIPOS_PLAZO_LARGO.includes(d.tipo)) {
      score += 25;
      senales.push(`Plazo ${d.diasCierre}d`);
    } else if (d.diasCierre > 0 && d.diasCierre <= 3) {
      score += 30;
      senales.push(`Plazo crítico ${d.diasCierre}d`);
    }
    if (d.convocatoria === 0) {
      score += 20;
      senales.push('Conv. cerrada');
    }
    if (d.oferentes > 0 && d.oferentes <= 2) {
      score += 15;
      senales.push(`${d.oferentes} oferente(s)`);
    }
    if (d.extensionPlazo === 1) {
      score += 10;
      senales.push('Se extendió');
    }
    if (d.tomaRazon === 1) score -= 10; // Contraloría supervisa

    const ruts = d.rutsAdjudicados ?? [];
    if (ruts.length > 2 && new Set(ruts).size === 1) {
      score += 20;
      senales.push('Todos ítems mismo proveedor');
    }

    return { score: Math.min(100, Math.max(0, score)), senales };
  }
}
