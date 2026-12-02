import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { mensajeDeError } from '../../core/http/errors';
import { HistorialApi } from '../../data-access/historial.api';
import { DatosProveedor } from '../../domain/historial';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { Loading } from '../../shared/ui/loading';
import { EmpresasStore } from '../../state/empresas.store';
import { LineasTabla } from './lineas-tabla';

/** Qué ha vendido un proveedor (o tu empresa) según las órdenes de compra. Siempre por RUT. */
@Component({
  selector: 'app-ficha-proveedor',
  imports: [ReactiveFormsModule, ClpPipe, Loading, LineasTabla],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ficha-proveedor.html',
})
export class FichaProveedor {
  private readonly api = inject(HistorialApi);
  protected readonly empresas = inject(EmpresasStore);

  protected readonly form = new FormGroup({
    rut: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly ficha = signal<DatosProveedor | null>(null);

  protected usar(rut: string): void {
    this.form.controls.rut.setValue(rut);
    void this.buscar();
  }

  protected async buscar(): Promise<void> {
    const rut = this.form.controls.rut.value.trim();
    if (!rut) return;
    this.cargando.set(true);
    this.error.set('');
    try {
      this.ficha.set(await this.api.proveedor(rut));
    } catch (e) {
      this.error.set(mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}
