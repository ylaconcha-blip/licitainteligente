import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LineaCompra } from '../../domain/historial';
import { ClpPipe } from '../../shared/pipes/clp.pipe';

/** Tabla de líneas de órdenes de compra (datos reales). */
@Component({
  selector: 'app-lineas-tabla',
  imports: [ClpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>OC</th>
            <th>Organismo</th>
            @if (conProveedor()) {
              <th>Proveedor</th>
            }
            <th>Especificación</th>
            <th>Cant.</th>
            <th>Precio neto</th>
            <th>Vía</th>
          </tr>
        </thead>
        <tbody>
          @for (l of lineas(); track l.codigoOc + $index) {
            <tr>
              <td>{{ (l.fecha ?? l.mes).slice(0, 10) }}</td>
              <td class="faint">{{ l.codigoOc }}</td>
              <td>{{ l.organismo ?? '—' }}</td>
              @if (conProveedor()) {
                <td>{{ l.proveedor ?? l.rutProveedor ?? '—' }}</td>
              }
              <td [title]="l.especificacion">
                {{
                  l.especificacion.length > 70
                    ? l.especificacion.slice(0, 70) + '…'
                    : l.especificacion
                }}
              </td>
              <td>{{ l.cantidad ?? '—' }} {{ l.unidad ?? '' }}</td>
              <td class="bold">{{ l.precioNeto | clp }}</td>
              <td>{{ l.compraAgil ? 'Compra Ágil' : (l.procedencia ?? '—') }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class LineasTabla {
  readonly lineas = input.required<readonly LineaCompra[]>();
  readonly conProveedor = input(true);
}
