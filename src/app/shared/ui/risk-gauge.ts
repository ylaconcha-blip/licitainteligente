import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EscalaRiesgo } from '../../domain/riesgo';

const R = 44;
const CX = 65;
const CY = 60;

/** Medidor semicircular 0–100. */
@Component({
  selector: 'app-risk-gauge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      width="130"
      height="74"
      viewBox="0 0 130 74"
      role="img"
      [attr.aria-label]="'Índice de riesgo ' + score() + ' de 100'"
    >
      <path [attr.d]="fondo" fill="none" stroke="#e5e5e0" stroke-width="8" stroke-linecap="round" />
      <path
        [attr.d]="arco()"
        fill="none"
        [attr.stroke]="nivel().color"
        stroke-width="8"
        stroke-linecap="round"
      />
      <text
        [attr.x]="cx"
        [attr.y]="cy - 2"
        text-anchor="middle"
        font-size="18"
        font-weight="700"
        [attr.fill]="nivel().color"
      >
        {{ score() }}
      </text>
      <text [attr.x]="cx" [attr.y]="cy + 12" text-anchor="middle" font-size="9" fill="#888">
        /100
      </text>
    </svg>
    <div class="text-xs bold" [style.color]="nivel().color">{{ nivel().etiqueta }}</div>
  `,
  host: { class: 'gauge' },
})
export class RiskGauge {
  readonly score = input.required<number>();
  protected readonly cx = CX;
  protected readonly cy = CY;
  protected readonly fondo = `M${CX - R},${CY} A${R},${R} 0 0,1 ${CX + R},${CY}`;
  protected readonly nivel = computed(() => EscalaRiesgo.nivel(this.score()));
  protected readonly arco = computed(() => {
    const ang = Math.PI + (this.score() / 100) * Math.PI;
    return `M${CX - R},${CY} A${R},${R} 0 0,1 ${CX + R * Math.cos(ang)},${CY + R * Math.sin(ang)}`;
  });
}
