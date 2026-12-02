import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { EmpresasStore } from '../../state/empresas.store';
import { LicitacionesStore } from '../../state/licitaciones.store';

@Component({
  selector: 'app-top-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="topbar">
      <div>
        <h1>LicitaInteligente <span class="beta-tag">BETA</span></h1>
        <div class="text-xs muted">Mercado Público Chile</div>
      </div>
      <div class="topbar-right">
        <div class="empresa-selector">
          <span class="empresa-dot" [style.background]="empresas.activa().color"></span>
          <label class="visually-hidden" for="empresa-activa">Empresa activa</label>
          <select
            id="empresa-activa"
            [value]="empresas.activa().id"
            (change)="cambiarEmpresa($event)"
          >
            @for (e of empresas.empresas(); track e.id) {
              <option [value]="e.id" [selected]="e.id === empresas.activa().id">
                {{ e.nombre }}
              </option>
            }
          </select>
        </div>
        <span class="badge" [class]="estadoBadge().clase">{{ estadoBadge().texto }}</span>
        <button
          type="button"
          class="btn btn-primary btn-sm"
          [disabled]="licitaciones.estado() === 'barriendo'"
          (click)="licitaciones.barrer()"
        >
          ↻ Barrido
        </button>
      </div>
    </header>
  `,
})
export class TopBar {
  protected readonly empresas = inject(EmpresasStore);
  protected readonly licitaciones = inject(LicitacionesStore);

  protected readonly estadoBadge = computed(() => {
    switch (this.licitaciones.estado()) {
      case 'barriendo':
        return { clase: 'badge-loading', texto: 'Barriendo…' };
      case 'en-vivo':
        return { clase: 'badge-live', texto: 'API en vivo' };
      case 'demo':
        return { clase: 'badge-demo', texto: 'Modo demo' };
      default:
        return { clase: 'badge-loading', texto: 'Iniciando' };
    }
  });

  protected cambiarEmpresa(ev: Event): void {
    this.empresas.activar((ev.target as HTMLSelectElement).value);
  }
}
