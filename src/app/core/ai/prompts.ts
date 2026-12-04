/**
 * Prompts de la capa 🔵. Cada prompt separa explícitamente
 * [DATOS REALES], [ANÁLISIS APP] y [PREDICCIÓN] para no mezclar fuentes.
 * Regla: no pedir a la IA cifras que no estén respaldadas por los datos que recibe.
 */
export class Prompts {
  static keywordsEmpresa(descripcion: string, rubro: string): string {
    return `Empresa chilena:"${descripcion}". Rubro:${rubro}. Genera 15-20 keywords cortas para encontrar licitaciones en Mercado Público Chile. Responde SOLO con keywords separadas por coma.`;
  }
}
