import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { CompraAgil, CompraAgilDetalle } from '../../domain/compra-agil';
import { URL_PORTAL_COMPRA_AGIL } from '../../domain/guardada';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { BotonGuardar } from '../../shared/ui/boton-guardar';
import { DataItem } from '../../shared/ui/data-item';
import { GuardadasStore } from '../../state/guardadas.store';

@Component({
  selector: 'app-compra-agil-detalle',
  imports: [DatePipe, ClpPipe, DataItem, BotonGuardar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let ca = compra();
    @let d = detalle();
    <article class="panel">
      <div class="row-between mb-1">
        <h3 class="grow">{{ ca.nombre }}</h3>
        <app-boton-guardar
          [guardada]="guardadas.esGuardada('compra-agil', ca.codigo)"
          (alternar)="guardadas.alternarCompraAgil(ca)"
        />
        <a [href]="urlPortal" target="_blank" rel="noopener" class="text-xs"
          >Portal Compra Ágil →</a
        >
        <button
          type="button"
          class="btn btn-sm"
          aria-label="Cerrar detalle"
          (click)="cerrar.emit()"
        >
          ✕
        </button>
      </div>
      <div class="text-xs muted mb-1">
        ID: <b>{{ ca.codigo }}</b>
      </div>
      @if (d?.descripcion) {
        <p class="text-sm muted mb-1">{{ d!.descripcion.slice(0, 400) }}</p>
      }
      <div class="data-grid">
        <app-data-item
          etiqueta="Organismo"
          [valor]="d?.organismo || ca.organismo"
          [fuente]="d?.organismo || ca.organismo ? 'real' : 'nd'"
        />
        <app-data-item
          etiqueta="Monto disponible"
          [valor]="d?.montoDisponible || ca.montoDisponible | clp"
          tono="green"
        />
        <app-data-item
          etiqueta="Cierre"
          [valor]="ca.fechaCierre ? (ca.fechaCierre | date: 'dd-MM-yyyy HH:mm') : ''"
        />
        <app-data-item
          etiqueta="Cotizaciones"
          [valor]="d ? d.cotizaciones.length : ca.ofertasRecibidas"
        />
        <app-data-item
          etiqueta="Plazo entrega"
          [valor]="d?.plazoEntregaDias ? d!.plazoEntregaDias + ' días' : ''"
          [fuente]="d?.plazoEntregaDias ? 'real' : 'nd'"
        />
        <app-data-item etiqueta="Región" [valor]="ca.region" [fuente]="ca.region ? 'real' : 'nd'" />
      </div>
      @if (d) {
        @if (d.productos.length) {
          <div class="sec-title">Productos solicitados 🟢</div>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cant.</th>
                  <th>Unidad</th>
                </tr>
              </thead>
              <tbody>
                @for (p of d.productos; track $index) {
                  <tr>
                    <td>{{ p.nombre }}</td>
                    <td>{{ p.cantidad ?? '—' }}</td>
                    <td>{{ p.unidad || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        @if (d.cotizaciones.length) {
          <div class="sec-title mt-1">Proveedores cotizando ({{ d.cotizaciones.length }}) 🟢</div>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Proveedor</th>
                  <th>RUT</th>
                  <th>EMT</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                @for (c of d.cotizaciones; track $index) {
                  <tr [class.winner]="c.ganadora">
                    <td>
                      {{ c.razonSocial || '—' }}
                      @if (c.ganadora) {
                        ✓
                      }
                    </td>
                    <td>{{ c.rut || '—' }}</td>
                    <td>
                      @if (c.esEmt) {
                        <span class="tag tag-ok">EMT</span>
                      } @else {
                        —
                      }
                    </td>
                    <td>{{ c.monto | clp }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      } @else {
        <div class="notice notice-warn">
          No se pudo cargar el detalle (¿cuota agotada?). Se muestran solo datos del listado.
        </div>
      }
    </article>
  `,
  styles: `
    .winner td {
      font-weight: 700;
      color: #3b6d11;
    }
  `,
})
export class CompraAgilDetalleView {
  protected readonly guardadas = inject(GuardadasStore);
  protected readonly urlPortal = URL_PORTAL_COMPRA_AGIL;
  readonly compra = input.required<CompraAgil>();
  readonly detalle = input<CompraAgilDetalle | null>(null);
  readonly cerrar = output<void>();
}
