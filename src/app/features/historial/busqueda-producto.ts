import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { mensajeDeError } from '../../core/http/errors';
import { HistorialApi } from '../../data-access/historial.api';
import { FiltroProducto, ResultadoProducto } from '../../domain/historial';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { Loading } from '../../shared/ui/loading';
import { LineasTabla } from './lineas-tabla';

/**
 * ¿Quién vende este producto y a qué precio? Base de los módulos 2 y 3 del protocolo:
 * incumbente, competidores y precio de referencia.
 */
@Component({
  selector: 'app-busqueda-producto',
  imports: [ReactiveFormsModule, ClpPipe, Loading, LineasTabla],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './busqueda-producto.html',
})
export class BusquedaProducto {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly api = inject(HistorialApi);

  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly resultado = signal<ResultadoProducto | null>(null);

  protected readonly form = this.fb.group({
    incluye: ['', [Validators.required, Validators.minLength(2)]],
    requiere: [''],
    excluye: [''],
    region: [''],
    organismo: [''],
    precioMin: [null as number | null],
    precioMax: [null as number | null],
    meses: [12],
  });

  protected async buscar(): Promise<void> {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const busqueda: FiltroProducto = {
      incluye: v.incluye.trim(),
      ...(v.requiere.trim() && { requiere: v.requiere.trim() }),
      ...(v.excluye.trim() && { excluye: v.excluye.trim() }),
      ...(v.region.trim() && { region: v.region.trim() }),
      ...(v.organismo.trim() && { organismo: v.organismo.trim() }),
      ...(v.precioMin !== null && { precioMin: v.precioMin }),
      ...(v.precioMax !== null && { precioMax: v.precioMax }),
      meses: v.meses,
    };
    this.cargando.set(true);
    this.error.set('');
    try {
      this.resultado.set(await this.api.buscarProducto(busqueda));
    } catch (e) {
      this.error.set(mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}
