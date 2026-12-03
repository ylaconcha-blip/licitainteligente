import { Injectable } from '@angular/core';
import { CompraAgil } from './compra-agil';
import { Empresa, listarCodigosOnu } from './empresa';
import { Licitacion } from './licitacion';
import { SubrubroCatalogo } from './subrubros';
import { Termino, TextoBuscable } from './texto';

/** Resultado del cálculo de afinidad de una licitación con una empresa. */
export interface Afinidad {
  /** 0–100. 0 = nada del perfil calza o quedó excluida. */
  readonly score: number;
  readonly subrubro: string | null;
  readonly motivos: readonly string[];
  readonly excluidaPor: string | null;
}

/** Pesos del puntaje. La relevancia manda; el resto solo ajusta entre las relevantes. */
export const PESOS = {
  keywordTitulo: 25,
  topeTitulo: 50,
  keywordCuerpo: 10,
  topeCuerpo: 30,
  categoriaOnu: 30,
  organismo: 10,
  subrubro: 10,
  montoSobreTope: -15,
  reclamos: -5,
} as const;

const SIN_AFINIDAD: Omit<Afinidad, 'excluidaPor'> = { score: 0, subrubro: null, motivos: [] };

/** 🟡 Afinidad empresa ↔ oportunidad por texto, categoría ONU y monto. */
@Injectable({ providedIn: 'root' })
export class CalculadorCompatibilidad {
  licitacion(l: Licitacion, e: Empresa): Afinidad {
    const items = l.detalle?.items ?? [];
    const titulo = new TextoBuscable(l.nombre);
    const cuerpo = new TextoBuscable(
      l.descripcion,
      ...items.flatMap((i) => [i.producto, i.categoria, i.especificacion]),
    );

    const excluidaPor = this.exclusion(e, new TextoBuscable(l.nombre, l.descripcion));
    if (excluidaPor) return { ...SIN_AFINIDAD, excluidaPor };

    const keywords = Termino.lista(e.keywords);
    const enTitulo = titulo.calzan(keywords);
    const enCuerpo = cuerpo.calzan(keywords.filter((k) => !enTitulo.includes(k)));
    const enOrganismo = new TextoBuscable(l.organismo).calzan(
      keywords.filter((k) => !enTitulo.includes(k) && !enCuerpo.includes(k)),
    );
    const onu = this.categoriaOnu(
      e,
      items.map((i) => i.codigoProducto),
    );
    const subrubro =
      e.subrubros.find(
        (id) => SubrubroCatalogo.coincide(id, titulo) || SubrubroCatalogo.coincide(id, cuerpo),
      ) ?? null;

    const motivos: string[] = [];
    let s = 0;
    if (enTitulo.length) {
      s += Math.min(PESOS.topeTitulo, enTitulo.length * PESOS.keywordTitulo);
      motivos.push(`Título: ${enTitulo.map((k) => k.original).join(', ')}`);
    }
    if (enCuerpo.length) {
      s += Math.min(PESOS.topeCuerpo, enCuerpo.length * PESOS.keywordCuerpo);
      motivos.push(`Descripción/productos: ${enCuerpo.map((k) => k.original).join(', ')}`);
    }
    if (enOrganismo.length) {
      s += PESOS.organismo;
      motivos.push(`Organismo: ${enOrganismo.map((k) => k.original).join(', ')}`);
    }
    if (onu) {
      s += PESOS.categoriaOnu;
      motivos.push(`Categoría ONU ${onu}`);
    }
    if (subrubro) {
      s += PESOS.subrubro;
      motivos.push(`Subrubro ${SubrubroCatalogo.porId(subrubro)?.label ?? subrubro}`);
    }
    if (s === 0) return { ...SIN_AFINIDAD, excluidaPor: null };

    if (e.montoMaximo > 0 && l.montoEstimado > e.montoMaximo) {
      s += PESOS.montoSobreTope;
      motivos.push('Monto sobre el máximo de la empresa');
    }
    if (l.reclamos > 0) s += PESOS.reclamos;

    return { score: Math.min(100, Math.max(1, s)), subrubro, motivos, excluidaPor: null };
  }

  compraAgil(ca: CompraAgil, e: Empresa, filtro = ''): number {
    const texto = new TextoBuscable(ca.nombre);
    if (this.exclusion(e, texto)) return 0;
    let s = 35;
    if (filtro && new Termino(filtro).calzaCon(texto)) s += 10;
    s += Math.min(25, texto.calzan(Termino.lista(e.keywords)).length * 8);
    if (ca.montoDisponible > 0 && ca.montoDisponible <= 3_000_000) s += 15;
    else if (ca.montoDisponible > 3_000_000 && ca.montoDisponible <= 8_000_000) s += 10;
    if (ca.ofertasRecibidas === 0) s += 10;
    else if (ca.ofertasRecibidas <= 2) s += 5;
    return Math.min(95, Math.max(15, s));
  }

  coincideKeywords(nombre: string, e: Empresa): boolean {
    const texto = new TextoBuscable(nombre);
    return !this.exclusion(e, texto) && texto.calzan(Termino.lista(e.keywords)).length > 0;
  }

  private exclusion(e: Empresa, texto: TextoBuscable): string | null {
    return texto.calzan(Termino.lista(e.exclusiones))[0]?.original ?? null;
  }

  /** Primer código de producto que empieza con un prefijo ONU de la empresa. */
  private categoriaOnu(e: Empresa, codigos: readonly string[]): string | null {
    const prefijos = listarCodigosOnu(e);
    if (!prefijos.length) return null;
    return codigos.find((c) => c && prefijos.some((p) => c.startsWith(p))) ?? null;
  }
}
