import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LicitacionesStore } from '../../state/licitaciones.store';
import { RouterLink } from '@angular/router';
import { GuardadasStore } from '../../state/guardadas.store';

@Component({
  selector: 'app-metrics-bar',
  imports: [RouterLink],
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
        <div class="metric-value ok-text">{{ m.mejorScore || '—' }}</div>
        <div class="metric-sub">keywords, ONU y subrubros</div>
      </div>
      <a class="metric" routerLink="/guardadas">
        <div class="metric-label">Guardadas por revisar</div>
        <div class="metric-value">{{ guardadas.pendientes().length || '—' }}</div>
        <div class="metric-sub">{{ proxima() }}</div>
      </a>
    </div>
  `,
})
export class MetricsBar {
  protected readonly licitaciones = inject(LicitacionesStore);
  protected readonly guardadas = inject(GuardadasStore);

  protected readonly proxima = computed(() => {
    const p = this.guardadas.proxima();
    if (!p) return 'sin cierres próximos';
    const horas = Math.round(p.dias * 24);
    return horas < 24
      ? `la próxima cierra en ${horas} h`
      : `la próxima cierra en ${Math.floor(p.dias)} días`;
  });
}
