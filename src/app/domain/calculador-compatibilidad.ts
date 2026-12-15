import { Injectable } from '@angular/core';
import { CompraAgil } from './compra-agil';
import { Empresa } from './empresa';
import { Licitacion } from './licitacion';
import { ConceptoBuscable, PESO_CONCEPTO, conceptosBuscables } from './mapa-busqueda';
import { Termino, TextoBuscable } from './texto';

/** Resultado del cálculo de afinidad de una licitación con una empresa. */
export interface Afinidad {
  /** 0–100. 0 = nada del mapa calza o quedó excluida. */
  readonly score: number;
  /** Conceptos del mapa que calzaron, del más fuerte al más débil. */
  readonly conceptos: readonly string[];
  readonly motivos: readonly string[];
  readonly excluidaPor: string | null;
}

/** Pesos fuera de los conceptos (ver PESO_CONCEPTO para los conceptos). */
export const PESOS = {
  categoriaOnu: 30,
  organismo: 10,
  montoSobreTope: -15,
  reclamos: -5,
} as const;

const SIN_AFINIDAD: Omit<Afinidad, 'excluidaPor'> = { score: 0, conceptos: [], motivos: [] };

interface Calce {
  readonly concepto: ConceptoBuscable;
  readonly donde: 'titulo' | 'cuerpo';
  readonly terminos: readonly Termino[];
  readonly puntos: number;
}

/**
 * 🟡 Afinidad empresa ↔ oportunidad. Cada concepto del mapa suma una vez, según su prioridad
 * y si calza en el título o solo en la descripción y productos.
 */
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

    const conceptos = conceptosBuscables(e.conceptos);
    const calces = this.calces(conceptos, titulo, cuerpo);
    const enOrganismo = new TextoBuscable(l.organismo).calzan(
      conceptos.filter((c) => !calces.some((x) => x.concepto === c)).flatMap((c) => c.terminos),
    );
    const onu = this.categoriaOnu(
      conceptos,
      items.map((i) => i.codigoProducto),
    );

    const motivos = calces.map(
      (x) =>
        `${x.concepto.nombre}${x.donde === 'cuerpo' ? ' (descripción/productos)' : ''}: ${x.terminos.map((t) => t.original).join(', ')}`,
    );
    let s = calces.reduce((total, x) => total + x.puntos, 0);
    if (enOrganismo.length) {
      s += PESOS.organismo;
      motivos.push(`Organismo: ${enOrganismo.map((k) => k.original).join(', ')}`);
    }
    if (onu) {
      s += PESOS.categoriaOnu;
      motivos.push(`Código ONU ${onu.codigo} (${onu.concepto.nombre})`);
    }
    if (s === 0) return { ...SIN_AFINIDAD, excluidaPor: null };

    if (e.montoMaximo > 0 && l.montoEstimado > e.montoMaximo) {
      s += PESOS.montoSobreTope;
      motivos.push('Monto sobre el máximo de la empresa');
    }
    if (l.reclamos > 0) s += PESOS.reclamos;

    return {
      score: Math.min(100, Math.max(1, s)),
      conceptos: [
        ...new Set([
          ...calces.map((x) => x.concepto.nombre),
          ...(onu ? [onu.concepto.nombre] : []),
        ]),
      ],
      motivos,
      excluidaPor: null,
    };
  }

  compraAgil(ca: CompraAgil, e: Empresa, filtro = ''): number {
    const texto = new TextoBuscable(ca.nombre);
    if (this.exclusion(e, texto)) return 0;
    let s = 35;
    if (filtro && new Termino(filtro).calzaCon(texto)) s += 10;
    s += Math.min(
      25,
      this.calces(conceptosBuscables(e.conceptos), texto, texto).reduce(
        (t, x) => t + Math.round(x.puntos / 3),
        0,
      ),
    );
    if (ca.montoDisponible > 0 && ca.montoDisponible <= 3_000_000) s += 15;
    else if (ca.montoDisponible > 3_000_000 && ca.montoDisponible <= 8_000_000) s += 10;
    if (ca.ofertasRecibidas === 0) s += 10;
    else if (ca.ofertasRecibidas <= 2) s += 5;
    return Math.min(95, Math.max(15, s));
  }

  /** ¿Algún concepto del mapa calza con el texto (y no está excluido)? */
  calzaConMapa(nombre: string, e: Empresa): boolean {
    const texto = new TextoBuscable(nombre);
    return (
      !this.exclusion(e, texto) &&
      conceptosBuscables(e.conceptos).some((c) => c.calzan(texto).length > 0)
    );
  }

  /** Un calce por concepto: en el título si aparece ahí, si no en el cuerpo. Mayor puntaje primero. */
  private calces(
    conceptos: readonly ConceptoBuscable[],
    titulo: TextoBuscable,
    cuerpo: TextoBuscable,
  ): Calce[] {
    const calces: Calce[] = [];
    for (const concepto of conceptos) {
      const peso = PESO_CONCEPTO[concepto.prioridad];
      const enTitulo = concepto.calzan(titulo);
      if (enTitulo.length) {
        calces.push({ concepto, donde: 'titulo', terminos: enTitulo, puntos: peso.titulo });
        continue;
      }
      const enCuerpo = concepto.calzan(cuerpo);
      if (enCuerpo.length) {
        calces.push({ concepto, donde: 'cuerpo', terminos: enCuerpo, puntos: peso.cuerpo });
      }
    }
    return calces.sort((a, b) => b.puntos - a.puntos);
  }

  private exclusion(e: Empresa, texto: TextoBuscable): string | null {
    return texto.calzan(Termino.lista(e.exclusiones))[0]?.original ?? null;
  }

  /** Primer concepto del mapa con un prefijo ONU que cubra algún producto de la licitación. */
  private categoriaOnu(
    conceptos: readonly ConceptoBuscable[],
    codigos: readonly string[],
  ): { codigo: string; concepto: ConceptoBuscable } | null {
    for (const concepto of conceptos) {
      const codigo = concepto.codigoQueCalza(codigos);
      if (codigo) return { codigo, concepto };
    }
    return null;
  }
}
