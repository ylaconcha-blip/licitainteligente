import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { HistorialStore } from '../../state/historial.store';
import { BusquedaProducto } from './busqueda-producto';
import { FichaProveedor } from './ficha-proveedor';
import { HistorialConexion } from './historial-conexion';

type Pestana = 'producto' | 'proveedor';

@Component({
  selector: 'app-historial-page',
  imports: [HistorialConexion, BusquedaProducto, FichaProveedor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-historial-conexion />
    @if (store.conexion() === 'conectado' && store.tieneDatos()) {
      <div class="inner-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          class="inner-tab"
          [class.active]="pestana() === 'producto'"
          [attr.aria-selected]="pestana() === 'producto'"
          (click)="pestana.set('producto')"
        >
          Producto
        </button>
        <button
          type="button"
          role="tab"
          class="inner-tab"
          [class.active]="pestana() === 'proveedor'"
          [attr.aria-selected]="pestana() === 'proveedor'"
          (click)="pestana.set('proveedor')"
        >
          Proveedor
        </button>
      </div>
      @switch (pestana()) {
        @case ('producto') {
          <app-busqueda-producto />
        }
        @case ('proveedor') {
          <app-ficha-proveedor />
        }
      }
    }
  `,
})
export class HistorialPage implements OnInit {
  protected readonly store = inject(HistorialStore);
  protected readonly pestana = signal<Pestana>('producto');

  ngOnInit(): void {
    void this.store.verificar();
  }
}
