import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="loading" role="status"><span class="spinner"></span>{{ mensaje() }}</div>`,
})
export class Loading {
  readonly mensaje = input('Cargando…');
}
