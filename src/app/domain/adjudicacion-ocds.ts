export interface AdjudicacionOcds {
  readonly codigo: string;
  readonly titulo: string;
  readonly organismo: string;
  readonly ganador: string;
  readonly rutGanador: string;
  readonly monto: number;
  readonly fecha: string;
  readonly oferentes: number;
  readonly items: readonly ItemOcds[];
}

export interface ItemOcds {
  readonly descripcion: string;
  readonly cantidad: number;
  readonly precioUnitario: number;
  readonly unidad: string;
}
