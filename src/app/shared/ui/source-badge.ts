import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';

export type Fuente = 'real' | 'analisis' | 'nd';

const ETIQUETAS: Record<Fuente, { icono: string; texto: string }> = {
  real: { icono: '🟢', texto: 'Dato real API' },
  analisis: { icono: '🟡', texto: 'Análisis app' },
  nd: { icono: '⚪', texto: 'No disponible' },
};

/** Marca el origen de un dato: dato real de la API, análisis de la app o no disponible. */
@Component({
  selector: 'app-source-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'fuente-' + fuente()" [attr.title]="info().texto"
    >{{ info().icono }}
    @if (conTexto()) {
      {{ info().texto }}
    }
  </span>`,
})
export class SourceBadge {
  readonly fuente = input.required<Fuente>();
  readonly conTexto = input(false, { transform: booleanAttribute });
  protected readonly info = computed(() => ETIQUETAS[this.fuente()]);
}

/** Leyenda con las tres fuentes. */
@Component({
  selector: 'app-source-legend',
  imports: [SourceBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="leyenda">
    <app-source-badge fuente="real" conTexto />
    <app-source-badge fuente="analisis" conTexto />
    <app-source-badge fuente="nd" conTexto />
  </div>`,
})
export class SourceLegend {}
