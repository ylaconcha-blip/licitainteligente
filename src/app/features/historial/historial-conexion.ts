import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { SettingsStore } from '../../core/settings.store';
import { Loading } from '../../shared/ui/loading';
import { HistorialStore } from '../../state/historial.store';

/** Estado del servidor local, meses cargados y carga de zips pendientes. */
@Component({
  selector: 'app-historial-conexion',
  imports: [ReactiveFormsModule, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './historial-conexion.html',
})
export class HistorialConexion {
  protected readonly store = inject(HistorialStore);
  private readonly settings = inject(SettingsStore);
  protected readonly form = new FormGroup({
    url: new FormControl(this.settings.servidorLocal(), { nonNullable: true }),
  });

  protected guardarUrl(): void {
    this.settings.setServidorLocal(this.form.controls.url.value);
    void this.store.verificar();
  }
}
