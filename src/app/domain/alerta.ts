export interface Alerta {
  readonly id: number;
  readonly keyword: string;
  readonly scoreMinimo: number;
  readonly montoMinimo: number;
  readonly montoMaximo: number;
  /** Id de empresa; null = todas. */
  readonly empresaId: string | null;
}
