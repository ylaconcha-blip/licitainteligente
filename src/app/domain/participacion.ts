export type ResultadoParticipacion = 'pending' | 'won' | 'lost';

export interface Participacion {
  readonly codigo: string;
  readonly nombre: string;
  readonly organismo: string;
  readonly monto: string;
  readonly resultado: ResultadoParticipacion;
  readonly puntaje: string;
  readonly notas: string;
  readonly fecha: string;
  readonly empresaNombre: string;
}

export interface EntradaRadar {
  readonly organismo: string;
  readonly score: number;
  readonly hora: string;
}
