import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { APP_CONFIG } from '../../core/config/app-config';
import { LicitacionAnalizada } from '../../domain/licitacion';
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
  readonly guardada = input(false);
  readonly seleccionar = output<string>();

  protected readonly claseScore = computed(() => claseScore(this.licitacion().score));
  protected readonly subrubro = computed(() => {
    const id = this.licitacion().subrubro;
    return id ? (SubrubroCatalogo.porId(id) ?? null) : null;
  });
  protected readonly publicada = computed(() => {
    const d = this.licitacion().diasPublicada;
    if (d === 0) return 'hoy';
    return d === null ? `hace más de ${this.config.barridoDias} días` : `hace ${d}d`;
  });
  /** Borde rojo solo por datos reales del detalle: reclamos o convocatoria cerrada. */
  protected readonly marcada = computed(() => {
    const l = this.licitacion();
    return l.reclamos > 0 || l.convocatoria === 0;
  });
}
