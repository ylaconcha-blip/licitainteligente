export interface NivelRiesgo {
  readonly etiqueta: string;
  readonly color: string;
  readonly fondo: string;
}

/** Escala de riesgo 0–100 compartida por toda la app. */
export class EscalaRiesgo {
  static nivel(score: number): NivelRiesgo {
    if (score >= 76) return { etiqueta: 'Riesgo crítico', color: '#A32D2D', fondo: '#F7C1C1' };
    if (score >= 51) return { etiqueta: 'Riesgo alto', color: '#E24B4A', fondo: '#FAEEDA' };
    if (score >= 26) return { etiqueta: 'Riesgo moderado', color: '#BA7517', fondo: '#FAC775' };
    return { etiqueta: 'Riesgo bajo', color: '#3B6D11', fondo: '#EAF3DE' };
  }
}

export const MODALIDAD_PAGO: Readonly<Record<string, string>> = {
  '1': '30 días',
  '2': '30-60-90 días',
  '3': 'Al día',
  '4': 'Anual',
  '6': 'Contra entrega',
  '7': 'Mensual',
  '10': '60 días',
};
