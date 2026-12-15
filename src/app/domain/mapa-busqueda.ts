import { Termino, TextoBuscable } from './texto';

/**
 * Mapa de búsqueda de una empresa: conceptos (lo que hace) con sus términos (cómo lo escriben
 * los compradores). Cada concepto cuenta una sola vez, sin importar cuántos sinónimos calcen:
 * así un rubro con muchas palabras no tapa a otro con pocas.
 */

export type Prioridad = 'alta' | 'media' | 'baja';

export const PRIORIDADES: readonly { readonly id: Prioridad; readonly texto: string }[] = [
  { id: 'alta', texto: 'Alta · lo principal' },
  { id: 'media', texto: 'Media' },
  { id: 'baja', texto: 'Baja · ocasional' },
];

export interface Concepto {
  readonly nombre: string;
  readonly prioridad: Prioridad;
  /** Términos separados por coma o salto de línea (sin importar tildes, mayúsculas ni plural). */
  readonly terminos: string;
  /**
   * Prefijos de código de producto ONU (UNSPSC) separados por coma: "4511" cubre la familia,
   * "451116" la clase y "45111616" un producto.
   */
  readonly codigos: string;
}

/** Prefijos ONU válidos (solo dígitos, sin repetir). */
export function listarCodigos(codigos: string): string[] {
  return [
    ...new Set(
      codigos
        .split(/[\s,;]+/)
        .map((c) => c.replace(/\D/g, ''))
        .filter(Boolean),
    ),
  ];
}

/** Puntaje de un concepto según dónde calza. El título pesa el doble que el resto. */
export const PESO_CONCEPTO: Readonly<Record<Prioridad, { titulo: number; cuerpo: number }>> = {
  alta: { titulo: 40, cuerpo: 20 },
  media: { titulo: 25, cuerpo: 12 },
  baja: { titulo: 12, cuerpo: 6 },
};

/** Concepto preparado para buscar. */
export class ConceptoBuscable {
  readonly terminos: readonly Termino[];
  readonly codigos: readonly string[];

  constructor(readonly concepto: Concepto) {
    this.terminos = Termino.lista(concepto.terminos);
    this.codigos = listarCodigos(concepto.codigos);
  }

  get nombre(): string {
    return this.concepto.nombre;
  }

  get prioridad(): Prioridad {
    return this.concepto.prioridad;
  }

  /** Términos del concepto que aparecen en el texto. */
  calzan(texto: TextoBuscable): Termino[] {
    return texto.calzan(this.terminos);
  }

  /** Primer código de producto que cae bajo alguno de los prefijos ONU del concepto. */
  codigoQueCalza(codigosProducto: readonly string[]): string | null {
    if (!this.codigos.length) return null;
    return (
      codigosProducto.find((c) => c && this.codigos.some((prefijo) => c.startsWith(prefijo))) ??
      null
    );
  }
}

/** Conceptos con algo que buscar: términos, códigos ONU o ambos. */
export function conceptosBuscables(conceptos: readonly Concepto[]): ConceptoBuscable[] {
  return conceptos
    .map((c) => new ConceptoBuscable(c))
    .filter((c) => c.terminos.length > 0 || c.codigos.length > 0);
}

/** Todos los términos del mapa, sin repetir (para mostrar o buscar en APIs). */
export function todosLosTerminos(conceptos: readonly Concepto[]): string[] {
  return Termino.lista(conceptos.map((c) => c.terminos).join(',')).map((t) => t.original);
}
