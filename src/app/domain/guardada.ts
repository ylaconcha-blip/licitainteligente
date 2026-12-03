import { CompraAgil } from './compra-agil';
import { Empresa } from './empresa';
import { Licitacion } from './licitacion';

export type TipoGuardada = 'licitacion' | 'compra-agil';
export type EstadoGuardada = 'por-revisar' | 'en-preparacion' | 'ofertada' | 'descartada';

export const ETIQUETAS_ESTADO: Readonly<Record<EstadoGuardada, string>> = {
  'por-revisar': 'Por revisar',
  'en-preparacion': 'En preparación',
  ofertada: 'Ofertada',
  descartada: 'Descartada',
};

/**
 * Licitación o Compra Ágil guardada para revisar después. Mismo contrato que el servidor local.
 * Se sincroniza por `id`; gana la versión con `actualizadoEn` más reciente. Las quitadas quedan
 * con `eliminada: true` para que la eliminación también llegue al otro lado.
 */
export interface Guardada {
  readonly id: string;
  readonly tipo: TipoGuardada;
  readonly codigo: string;
  readonly nombre: string;
  readonly organismo: string;
  readonly region: string;
  readonly monto: number;
  readonly empresaRut: string;
  readonly empresaNombre: string;
  /** ISO local de Mercado Público ("2026-12-15T15:00:00") o vacío. */
  readonly fechaCierre: string;
  readonly fechaPreguntas: string;
  readonly link: string;
  readonly estado: EstadoGuardada;
  readonly nota: string;
  /** Estado informado por Mercado Público en la última revisión. */
  readonly estadoMp: string;
  /** Cambios detectados al revisar, del más nuevo al más antiguo. */
  readonly cambios: readonly string[];
  readonly guardadaEn: string;
  readonly actualizadoEn: string;
  readonly eliminada: boolean;
}

export type Urgencia = 'cerrada' | 'urgente' | 'pronto' | 'normal' | 'sin-fecha';

export const URL_PORTAL_COMPRA_AGIL = 'https://compra-agil.mercadopublico.cl/';

export function urlLicitacion(codigo: string): string {
  return `https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?idlicitacion=${encodeURIComponent(codigo)}`;
}

export function idGuardada(tipo: TipoGuardada, codigo: string): string {
  return `${tipo}:${codigo}`;
}

/** Días (con decimales) que faltan para una fecha; null si no hay fecha válida. */
export function diasHasta(fecha: string, ahora: Date): number | null {
  const t = Date.parse(fecha);
  return Number.isNaN(t) ? null : (t - ahora.getTime()) / 86_400_000;
}

/** Semáforo por cierre: cerrada, ≤ 2 días, ≤ 7 días o más. */
export function urgencia(g: Pick<Guardada, 'fechaCierre'>, ahora: Date): Urgencia {
  const d = diasHasta(g.fechaCierre, ahora);
  if (d === null) return 'sin-fecha';
  if (d < 0) return 'cerrada';
  if (d <= 2) return 'urgente';
  if (d <= 7) return 'pronto';
  return 'normal';
}

/**
 * Une dos listas por `id`; ante el mismo id gana la de `actualizadoEn` más reciente.
 * En empate gana `b` (lo que llega último).
 */
export function fusionarGuardadas(a: readonly Guardada[], b: readonly Guardada[]): Guardada[] {
  const porId = new Map<string, Guardada>();
  for (const g of [...a, ...b]) {
    const actual = porId.get(g.id);
    if (!actual || Date.parse(g.actualizadoEn) >= Date.parse(actual.actualizadoEn)) {
      porId.set(g.id, g);
    }
  }
  return [...porId.values()];
}

function base(
  e: Empresa,
  ahora: Date,
): Pick<
  Guardada,
  | 'empresaRut'
  | 'empresaNombre'
  | 'estado'
  | 'nota'
  | 'cambios'
  | 'guardadaEn'
  | 'actualizadoEn'
  | 'eliminada'
> {
  const iso = ahora.toISOString();
  return {
    empresaRut: e.rut,
    empresaNombre: e.nombre,
    estado: 'por-revisar',
    nota: '',
    cambios: [],
    guardadaEn: iso,
    actualizadoEn: iso,
    eliminada: false,
  };
}

export function guardadaDesdeLicitacion(l: Licitacion, e: Empresa, ahora: Date): Guardada {
  return {
    ...base(e, ahora),
    id: idGuardada('licitacion', l.codigo),
    tipo: 'licitacion',
    codigo: l.codigo,
    nombre: l.nombre,
    organismo: l.organismo,
    region: l.region,
    monto: l.montoEstimado,
    fechaCierre: l.fechaCierre,
    fechaPreguntas: l.detalle?.fechaFinalPreguntas ?? '',
    link: urlLicitacion(l.codigo),
    estadoMp: '',
  };
}

export function guardadaDesdeCompraAgil(ca: CompraAgil, e: Empresa, ahora: Date): Guardada {
  return {
    ...base(e, ahora),
    id: idGuardada('compra-agil', ca.codigo),
    tipo: 'compra-agil',
    codigo: ca.codigo,
    nombre: ca.nombre,
    organismo: ca.organismo,
    region: ca.region,
    monto: ca.montoDisponible,
    fechaCierre: ca.fechaCierre,
    fechaPreguntas: '',
    link: URL_PORTAL_COMPRA_AGIL,
    estadoMp: '',
  };
}
