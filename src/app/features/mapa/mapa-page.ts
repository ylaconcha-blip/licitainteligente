import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { EscalaRiesgo } from '../../domain/riesgo';
import { colorScore } from '../../shared/ui/score-bar';
import { LicitacionesStore } from '../../state/licitaciones.store';
import { RadarStore } from '../../state/radar.store';

interface CeldaOrganismo {
  readonly nombre: string;
  readonly promedio: number;
  readonly color: string;
  readonly fondo: string;
  readonly riesgo: number | null;
  readonly reclamos: number;
  readonly cerradas: number;
}

/** 🟡 Afinidad promedio por organismo con la empresa activa. */
@Component({
  selector: 'app-mapa-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mapa-page.html',
})
export class MapaPage {
  private readonly licitaciones = inject(LicitacionesStore);
  private readonly radar = inject(RadarStore);
  protected readonly escala = EscalaRiesgo;

  protected readonly celdas = computed<readonly CeldaOrganismo[]>(() => {
    const grupos = new Map<string, { scores: number[]; reclamos: number; cerradas: number }>();
    for (const l of this.licitaciones.analizadas()) {
      const k = l.organismo || 'Sin detalle cargado';
      const g = grupos.get(k) ?? { scores: [], reclamos: 0, cerradas: 0 };
      g.scores.push(l.score);
      g.reclamos += l.reclamos;
      if (l.convocatoria === 0) g.cerradas++;
      grupos.set(k, g);
    }
    return [...grupos.entries()]
      .map(([nombre, g]) => {
        const promedio = Math.round(g.scores.reduce((s, x) => s + x, 0) / g.scores.length);
        return {
          nombre,
          promedio,
          color: colorScore(promedio),
          fondo: promedio >= 70 ? '#EAF3DE' : promedio >= 50 ? '#FAEEDA' : '#FCEBEB',
          riesgo: this.radar.scoreDe(nombre),
          reclamos: g.reclamos,
          cerradas: g.cerradas,
        };
      })
      .sort((a, b) => b.promedio - a.promedio);
  });
}
