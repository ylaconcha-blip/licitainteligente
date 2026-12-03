export const TIPOS_GUARDADA = ['licitacion', 'compra-agil'] as const;
export type TipoGuardada = (typeof TIPOS_GUARDADA)[number];

export const ESTADOS_GUARDADA = [
  'por-revisar',
  'en-preparacion',
  'ofertada',
  'descartada',
] as const;
export type EstadoGuardada = (typeof ESTADOS_GUARDADA)[number];

/**
 * Licitación o Compra Ágil guardada para revisar después. Es el mismo contrato que usa la app web.
 * Se sincroniza por `id` y gana la versión con `actualizadoEn` más reciente.
 * Las quitadas quedan como `eliminada: true` para que la eliminación también se sincronice.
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
  readonly fechaCierre: string;
  readonly fechaPreguntas: string;
  readonly link: string;
  readonly estado: EstadoGuardada;
  readonly nota: string;
  readonly estadoMp: string;
  readonly cambios: readonly string[];
  readonly guardadaEn: string;
  readonly actualizadoEn: string;
  readonly eliminada: boolean;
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
