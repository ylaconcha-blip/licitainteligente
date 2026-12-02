import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { APP_CONFIG } from '../../core/config/app-config';
import { LicitacionAnalizada } from '../../domain/licitacion';
import { EscalaRiesgo } from '../../domain/riesgo';
import { SubrubroCatalogo } from '../../domain/subrubros';
import { MillonesPipe } from '../../shared/pipes/millones.pipe';
import { ScoreBar, claseScore } from '../../shared/ui/score-bar';

@Component({
  selector: 'app-licitacion-card',
  imports: [DatePipe, MillonesPipe, ScoreBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './licitacion-card.html',
})
export class LicitacionCard {
  private readonly config = inject(APP_CONFIG);

  readonly licitacion = input.required<LicitacionAnalizada>();
  readonly posicion = input.required<number>();
  readonly seleccionada = input(false);
  readonly seleccionar = output<string>();

  protected readonly claseScore = computed(() => claseScore(this.licitacion().score));
  protected readonly subrubro = computed(() => {
    const id = this.licitacion().subrubro;
    return id ? (SubrubroCatalogo.porId(id) ?? null) : null;
  });
  protected readonly nivelRiesgo = computed(() =>
    EscalaRiesgo.nivel(this.licitacion().riesgo.score),
  );
  protected readonly publicada = computed(() => {
    const d = this.licitacion().diasPublicada;
    if (d === 0) return 'Hoy';
    return d === null ? `+${this.config.barridoDias}d` : `hace ${d}d`;
  });
  protected readonly marcada = computed(() => {
    const l = this.licitacion();
    return l.riesgo.score > 30 || l.reclamos > 0 || l.convocatoria === 0;
  });
}
