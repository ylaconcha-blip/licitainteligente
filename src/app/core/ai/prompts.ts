import { Empresa } from '../../domain/empresa';

/**
 * Prompts de la capa 🔵. Cada prompt separa explícitamente
 * [DATOS REALES], [ANÁLISIS APP] y [PREDICCIÓN] para no mezclar fuentes.
 * Regla: no pedir a la IA cifras que no estén respaldadas por los datos que recibe.
 */
export class Prompts {
  static keywordsEmpresa(descripcion: string, rubro: string): string {
    return `Empresa chilena:"${descripcion}". Rubro:${rubro}. Genera 15-20 keywords cortas para encontrar licitaciones en Mercado Público Chile. Responde SOLO con keywords separadas por coma.`;
  }

  static bases(e: Empresa, texto: string, cobertura: string): string {
    return `[DATOS REALES — texto extraído del PDF de bases; ${cobertura}]
Empresa:${e.nombre}(${e.rubro},subrubros:[${e.subrubros.join(',')}])
[ANÁLISIS] Extrae solo lo que esté escrito en el texto. Si algo no aparece, responde "no aparece en el texto leído":
1)Criterios de evaluación y ponderaciones exactas
2)Requisitos mínimos habilitantes
3)Plazos críticos del proceso
4)Garantías requeridas
5)Experiencia mínima exigida
6)Señales de bases a medida (marcas específicas, requisitos excluyentes, ponderaciones inusuales), citando el texto
BASES:\n${texto}`;
  }
}
