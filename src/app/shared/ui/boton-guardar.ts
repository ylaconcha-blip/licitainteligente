import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Botón para guardar o quitar una oportunidad de "Guardadas". */
@Component({
  selector: 'app-boton-guardar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="btn btn-sm"
      [class.btn-primary]="!guardada()"
      [attr.aria-pressed]="guardada()"
      (click)="alternar.emit()"
    >
      {{ guardada() ? '★ Guardada (quitar)' : '☆ Guardar para revisar' }}
    </button>
  `,
})
export class BotonGuardar {
  readonly guardada = input.required<boolean>();
  readonly alternar = output();
}
