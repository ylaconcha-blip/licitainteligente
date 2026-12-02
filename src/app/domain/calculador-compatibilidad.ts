import { Injectable } from '@angular/core';
import { CompraAgil } from './compra-agil';
import { Empresa, listarKeywords } from './empresa';
import { Licitacion } from './licitacion';
import { SubrubroCatalogo } from './subrubros';

/** 🟡 Puntaje de compatibilidad empresa ↔ oportunidad (10–96 %). */
@Injectable({ providedIn: 'root' })
export class CalculadorCompatibilidad {
  licitacion(l: Licitacion, e: Empresa): number {
    const texto = `${l.nombre} ${l.descripcion}`.toLowerCase();
    let s = 30;
    const coincidencias = listarKeywords(e).filter((k) => texto.includes(k)).length;
    s += Math.min(30, coincidencias * 7);
    for (const id of e.subrubros) if (SubrubroCatalogo.coincide(id, texto)) s += 10;

    const tope = e.montoMaximo || 50_000_000;
    if (l.montoEstimado > 0 && l.montoEstimado <= tope) s += 8;
    else if (l.montoEstimado > tope) s -= 10;

    s += Math.min(7, e.experienciaAnios || 5);
    if (l.reclamos > 0) s -= 8;
    if (l.convocatoria === 0) s -= 6;
    return Math.min(96, Math.max(10, s));
  }

  compraAgil(ca: CompraAgil, e: Empresa, filtro = ''): number {
    const texto = ca.nombre.toLowerCase();
    let s = 35;
    if (filtro && texto.includes(filtro.toLowerCase())) s += 10;
    s += Math.min(25, listarKeywords(e).filter((k) => texto.includes(k)).length * 8);
    if (ca.montoDisponible > 0 && ca.montoDisponible <= 3_000_000) s += 15;
    else if (ca.montoDisponible > 3_000_000 && ca.montoDisponible <= 8_000_000) s += 10;
    if (ca.ofertasRecibidas === 0) s += 10;
    else if (ca.ofertasRecibidas <= 2) s += 5;
    return Math.min(95, Math.max(15, s));
  }

  /** Primer subrubro de la empresa que coincide con el texto de la licitación. */
  subrubro(l: Licitacion, e: Empresa): string | null {
    const texto = `${l.nombre} ${l.descripcion}`.toLowerCase();
    return e.subrubros.find((id) => SubrubroCatalogo.coincide(id, texto)) ?? null;
  }

  coincideKeywords(nombre: string, e: Empresa): boolean {
    const t = nombre.toLowerCase();
    return listarKeywords(e).some((k) => t.includes(k));
  }
}
