import { AdjudicacionOcds } from '../../domain/adjudicacion-ocds';
import { Competidor } from '../../domain/compra-agil';
import { Empresa } from '../../domain/empresa';
import { LicitacionAnalizada } from '../../domain/licitacion';
import { Participacion } from '../../domain/participacion';

const mm = (n: number): string => (n / 1e6).toFixed(1);

/**
 * Prompts de la capa 🔵. Cada prompt separa explícitamente
 * [DATOS REALES], [ANÁLISIS APP] y [PREDICCIÓN] para no mezclar fuentes.
 */
export class Prompts {
  static prediccionLicitacion(l: LicitacionAnalizada, e: Empresa): string {
    const d = l.detalle;
    const items = d?.items
      .slice(0, 4)
      .map((i) => i.producto)
      .filter(Boolean)
      .join(',');
    const riesgo = l.riesgo.senales.length
      ? `|riesgo_analizado:${l.riesgo.score}/100(${l.riesgo.senales.join(',')})`
      : '';
    return `[DATOS REALES API] Licitación Chile:"${l.nombre}"|org:"${l.organismo}"|id:${l.codigo}|tipo:${l.tipo}|$${mm(l.montoEstimado)}M ${l.moneda}|${l.diasCierre}d cierre|reclamos:${l.reclamos}|${l.convocatoria === 0 ? 'cerrada' : 'abierta'}|contraloría:${l.tomaRazon === 1 ? 'sí' : 'no'}|pago:${d?.modalidadPago || '?'}|dur:${d?.duracion || '?'}|subcontr:${d?.subcontratacion === 1 ? 'sí' : 'no'}${items ? `|items:[${items}]` : ''}${riesgo}
[ANÁLISIS APP] Score empresa:${l.score}%
[EMPRESA] ${e.nombre}(${e.experienciaAnios}a,${e.rubro},subrubros:[${e.subrubros.join(',')}])
[PREDICCIÓN SOLICITADA] 4 puntos breves:
1)Competencia esperada en Chile para este tipo de licitación
2)Requisitos técnicos y habilitantes probables
3)Estrategia de precio y táctica concreta
4)Probabilidad de ganar (%) y factor más crítico`;
  }

  static keywordsEmpresa(descripcion: string, rubro: string): string {
    return `Empresa chilena:"${descripcion}". Rubro:${rubro}. Genera 15-20 keywords cortas para encontrar licitaciones en Mercado Público Chile. Responde SOLO con keywords separadas por coma.`;
  }

  static riesgoManual(
    datos: string,
    scoreDuro: number,
    senales: readonly string[],
    bases: string,
  ): string {
    return `[DATOS REALES] ${datos}
[ANÁLISIS APP] Score duros:${scoreDuro}/100(${senales.join(',')})
${bases ? '[BASES] ' + bases : ''}
[PREDICCIÓN] INDICE:[0-100] NIVEL:[Bajo/Moderado/Alto/Crítico] SENALES:[lista] RECOMENDACION:[postular/analizar/evitar]`;
  }

  static aprendizaje(e: Empresa, ps: readonly Participacion[]): string {
    const resumen = ps
      .slice(0, 8)
      .map(
        (p) =>
          `${p.nombre.substring(0, 40)}:${p.resultado}${p.puntaje ? ' pts' + p.puntaje : ''}${p.notas ? ' ' + p.notas.substring(0, 50) : ''}`,
      )
      .join('\n');
    return `[ANÁLISIS+PREDICCIÓN] Historial ${e.nombre} Chile:\n${resumen}\nBreve:1)Patrones éxito/fracaso 2)Dónde van mejor 3)Errores 4)Recomendaciones 5)Próximo paso`;
  }

  static bases(e: Empresa, texto: string): string {
    return `[DATOS REALES — texto extraído del PDF de bases]
Empresa:${e.nombre}(${e.rubro},subrubros:[${e.subrubros.join(',')}])
[ANÁLISIS+PREDICCIÓN] Analiza breve:
1)Criterios evaluación+ponderaciones exactas
2)Requisitos mínimos habilitantes
3)Plazos críticos del proceso
4)Garantías requeridas
5)Experiencia mínima
6)🟡 Señales de riesgo (bases a medida, marcas específicas, ponderaciones inusuales)
7)🔵 Veredicto: ¿conviene postular? Factor más importante para ganar.
BASES:\n${texto}`;
  }

  static mercadoCompraAgil(
    keyword: string,
    e: Empresa,
    adjudicaciones: number,
    montoPromedio: number,
    top: readonly Competidor[],
  ): string {
    const ganadores = top
      .slice(0, 8)
      .map((c) => `${c.nombre}:${c.adjudicaciones}adj/$${Math.round(c.montoTotal / 1000)}K`)
      .join(' | ');
    return `[DATOS REALES API Compra Ágil Chile] Keyword:"${keyword}" | ${adjudicaciones} adjudicaciones | monto ganador promedio $${Math.round(montoPromedio / 1000)}K | ganadores: ${ganadores || 'sin datos'} | Empresa: ${e.nombre} (${e.rubro})
[PREDICCIÓN] 1) ¿Quién domina? 2) ¿Es competible? 3) Precio sugerido para ganar 4) Estrategia concreta.`;
  }

  static mercadoOcds(keyword: string, e: Empresa, adjs: readonly AdjudicacionOcds[]): string {
    const g = new Map<string, { n: number; m: number; orgs: Set<string> }>();
    for (const a of adjs.filter((x) => x.ganador)) {
      const x = g.get(a.ganador) ?? { n: 0, m: 0, orgs: new Set<string>() };
      x.n++;
      x.m += a.monto;
      x.orgs.add(a.organismo);
      g.set(a.ganador, x);
    }
    const resumen = [...g.entries()]
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 8)
      .map(([n, v]) => `${n}:${v.n}adj/$${mm(v.m)}M/${v.orgs.size}orgs`)
      .join(' | ');
    const precios = adjs
      .flatMap((a) => a.items)
      .filter((i) => i.precioUnitario > 0)
      .slice(0, 10)
      .map((i) => `${i.descripcion.substring(0, 40)}:$${i.precioUnitario.toLocaleString('es-CL')}`)
      .join(' · ');
    return `[DATOS REALES OCDS ChileCompra] Adjudicaciones "${keyword}" en Mercado Público Chile:
Proveedores: ${resumen}
Precios unitarios: ${precios || 'no disponibles'}
Empresa analizada: ${e.nombre}(${e.experienciaAnios}a,${e.rubro})

[PREDICCIÓN] Analiza:
1)Quiénes dominan este mercado y por qué
2)Concentración: ¿mercado abierto o capturado por pocos?
3)Rango de precios típico para presupuestar
4)¿Puede competir ${e.nombre}? Ventajas y brechas
5)Estrategia concreta para entrar o crecer en este mercado`;
  }
}
