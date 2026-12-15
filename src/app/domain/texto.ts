/**
 * Comparación de texto tolerante para licitaciones: ignora mayúsculas, tildes, plurales,
 * género y palabras vacías. "FERRETERIA" calza con "ferretería" y "MATERIAL DE ASEO" con "materiales".
 */

const PALABRAS_VACIAS: ReadonlySet<string> = new Set([
  'a',
  'al',
  'con',
  'de',
  'del',
  'e',
  'el',
  'en',
  'la',
  'las',
  'los',
  'o',
  'para',
  'por',
  'u',
  'y',
]);

/** Las palabras de hasta este largo se comparan exactas ("ti", "epp", "sag"); las demás por prefijo. */
const LARGO_EXACTO = 3;

/**
 * Letras que puede agregar una terminación (plural, género, -es, -ales) a la raíz. Más que eso
 * ya es otra palabra: "audio" no debe calzar con "audiovisual" ni "video" con "videovigilancia".
 */
const TERMINACION_MAXIMA = 4;

/** Minúsculas, sin tildes y sin signos. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim();
}

/** Raíz aproximada: quita plural y vocal final de género ("eléctricos" → "electric"). */
export function raiz(palabra: string): string {
  let r = palabra;
  if (r.length > 5 && r.endsWith('es')) r = r.slice(0, -2);
  else if (r.length > 4 && r.endsWith('s')) r = r.slice(0, -1);
  if (r.length > 5 && /[ao]$/.test(r)) r = r.slice(0, -1);
  return r;
}

function palabras(texto: string): string[] {
  return normalizar(texto)
    .split(' ')
    .filter((p) => p && !PALABRAS_VACIAS.has(p));
}

/** Término de búsqueda escrito por el usuario. Una frase calza si aparecen todas sus palabras. */
export class Termino {
  private readonly raices: readonly string[];

  constructor(readonly original: string) {
    this.raices = palabras(original).map(raiz);
  }

  /** Separa por coma o salto de línea, sin vacíos ni repetidos. */
  static lista(texto: string | null | undefined): Termino[] {
    const vistos = new Set<string>();
    const terminos: Termino[] = [];
    for (const parte of (texto ?? '').split(/[\n,;]/)) {
      const t = new Termino(parte.trim());
      const clave = t.raices.join(' ');
      if (!clave || vistos.has(clave)) continue;
      vistos.add(clave);
      terminos.push(t);
    }
    return terminos;
  }

  get vacio(): boolean {
    return this.raices.length === 0;
  }

  calzaCon(texto: TextoBuscable): boolean {
    return !this.vacio && this.raices.every((r) => texto.tienePalabra(r));
  }
}

/** Texto preparado una vez para buscar muchos términos. */
export class TextoBuscable {
  private readonly palabras: readonly string[];
  private readonly exactas: ReadonlySet<string>;

  constructor(...partes: readonly string[]) {
    this.palabras = palabras(partes.join(' '));
    this.exactas = new Set(this.palabras.map(raiz));
  }

  get vacio(): boolean {
    return this.palabras.length === 0;
  }

  tienePalabra(raizBuscada: string): boolean {
    if (raizBuscada.length <= LARGO_EXACTO) return this.exactas.has(raizBuscada);
    return this.palabras.some(
      (p) => p.startsWith(raizBuscada) && p.length - raizBuscada.length <= TERMINACION_MAXIMA,
    );
  }

  /** Términos que aparecen en este texto. */
  calzan(terminos: readonly Termino[]): Termino[] {
    return terminos.filter((t) => t.calzaCon(this));
  }
}
