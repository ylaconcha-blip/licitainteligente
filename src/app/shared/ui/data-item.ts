import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Fuente, SourceBadge } from './source-badge';

export type Tono = '' | 'red' | 'green' | 'amber';

/** Celda de dato con su etiqueta de origen. Sin valor muestra "—". */
@Component({
  selector: 'app-data-item',
  imports: [SourceBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="data-item">
    <div class="di-label">{{ etiqueta() }} <app-source-badge [fuente]="fuente()" /></div>
    <div class="di-val" [class]="tono()">
      @if (valor()) {
        {{ valor() }}
      } @else {
        <span class="di-nd">—</span>
      }
    </div>
  </div>`,
})
export class DataItem {
  readonly etiqueta = input.required<string>();
  readonly valor = input<string | number | null>('');
  readonly fuente = input<Fuente>('real');
  readonly tono = input<Tono>('');
}
