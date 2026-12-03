import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LicitacionesStore } from '../../state/licitaciones.store';
import { ParticipacionesStore } from '../../state/participaciones.store';

@Component({
  selector: 'app-metrics-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let m = licitaciones.metricas();
    <div class="metrics">
      <div class="metric">
        <div class="metric-label">Licitaciones vigentes</div>
        <div class="metric-value">{{ m.total || '—' }}</div>
        <div class="metric-sub">barridas</div>
      </div>
      <div class="metric">
        <div class="metric-label">Coinciden con tu perfil</div>
        <div class="metric-value accent">{{ m.relevantes || '—' }}</div>
        <div class="metric-sub">algo del perfil calza</div>
      </div>
      <div class="metric">
        <div class="metric-label">Mejor coincidencia</div>
        <div class="metric-value ok-text">{{ m.mejorScore }}%</div>
        <div class="metric-sub">keywords, ONU y subrubros</div>
      </div>
      <div class="metric">
        <div class="metric-label">Tasa de éxito</div>
        <div class="metric-value">{{ tasa() }}</div>
        <div class="metric-sub">tus participaciones</div>
      </div>
    </div>
  `,
})
export class MetricsBar {
  protected readonly licitaciones = inject(LicitacionesStore);
  private readonly participaciones = inject(ParticipacionesStore);

  protected readonly tasa = computed(() => {
    const t = this.participaciones.tasaExito();
    return t === null ? '—' : `${t}%`;
  });
}
