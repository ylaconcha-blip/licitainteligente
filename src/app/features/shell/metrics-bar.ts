import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AlertasStore } from '../../state/alertas.store';
import { LicitacionesStore } from '../../state/licitaciones.store';
import { ParticipacionesStore } from '../../state/participaciones.store';
import { RadarStore } from '../../state/radar.store';

@Component({
  selector: 'app-metrics-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let m = licitaciones.metricas();
    <div class="metrics">
      <div class="metric">
        <div class="metric-label">Licitaciones activas</div>
        <div class="metric-value">{{ m.total || '—' }}</div>
        <div class="metric-sub">vigentes barridas</div>
      </div>
      <div class="metric">
        <div class="metric-label">Para empresa activa</div>
        <div class="metric-value accent">{{ m.relevantes || '—' }}</div>
        <div class="metric-sub">relevantes</div>
      </div>
      <div class="metric">
        <div class="metric-label">Mejor score</div>
        <div class="metric-value ok">{{ m.mejorScore }}%</div>
        <div class="metric-sub">compatibilidad</div>
      </div>
      <div class="metric">
        <div class="metric-label">Con reclamos</div>
        <div class="metric-value danger">{{ m.conReclamos }}</div>
        <div class="metric-sub">licitaciones con detalle</div>
      </div>
      <div class="metric">
        <div class="metric-label">Alertas</div>
        <div class="metric-value">{{ alertas.delaEmpresa().length }}</div>
        <div class="metric-sub">configuradas</div>
      </div>
      <div class="metric">
        <div class="metric-label">Tasa éxito</div>
        <div class="metric-value">{{ tasa() }}</div>
        <div class="metric-sub">empresa activa</div>
      </div>
      <div class="metric">
        <div class="metric-label">Riesgo crítico</div>
        <div class="metric-value danger">{{ radar.criticos() }}</div>
        <div class="metric-sub">organismos</div>
      </div>
    </div>
  `,
  styles: `
    .accent {
      color: #185fa5;
    }
    .ok {
      color: #3b6d11;
    }
    .danger {
      color: #a32d2d;
    }
  `,
})
export class MetricsBar {
  protected readonly licitaciones = inject(LicitacionesStore);
  protected readonly alertas = inject(AlertasStore);
  protected readonly radar = inject(RadarStore);
  private readonly participaciones = inject(ParticipacionesStore);

  protected tasa(): string {
    const t = this.participaciones.tasaExito();
    return t === null ? '—' : `${t}%`;
  }
}
