import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Loading } from './loading';

export type TonoIa = 'green' | 'amber' | 'blue' | 'purple' | 'red';

/** Muestra el estado de una consulta a IA (cargando, error o texto). */
@Component({
  selector: 'app-ai-result',
  imports: [Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (cargando()) {
      <app-loading mensaje="🔵 Consultando IA…" />
    } @else if (error()) {
      <div class="ai-box ai-red">{{ error() }}</div>
    } @else if (texto()) {
      @if (titulo()) {
        <div class="sec-title">🔵 {{ titulo() }}</div>
      }
      <div class="ai-box pre-line" [class]="'ai-' + tono()">{{ texto() }}</div>
    }
  `,
})
export class AiResult {
  readonly cargando = input(false);
  readonly error = input('');
  readonly texto = input('');
  readonly titulo = input('');
  readonly tono = input<TonoIa>('purple');
}
