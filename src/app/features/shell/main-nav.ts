import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';

interface Pestana {
  readonly ruta: string;
  readonly texto: string;
  /** Necesita el servidor: no aparece en la compilación estática. */
  readonly servidor?: true;
}

const PESTANAS: readonly Pestana[] = [
  { ruta: '/top', texto: 'Top Licitaciones' },
  { ruta: '/empresas', texto: 'Mis empresas' },
  { ruta: '/guardadas', texto: 'Guardadas' },
  { ruta: '/bases', texto: 'Bases PDF', servidor: true },
  { ruta: '/compra-agil', texto: 'Compra Ágil' },
  { ruta: '/historial', texto: 'Historial de compras', servidor: true },
];

@Component({
  selector: 'app-main-nav',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="tabs" aria-label="Secciones">
      @for (p of pestanas; track p.ruta) {
        <a
          class="tab"
          [routerLink]="p.ruta"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          >{{ p.texto }}</a
        >
      }
    </nav>
  `,
})
export class MainNav {
  private readonly conServidor = inject(APP_CONFIG).conServidor;
  protected readonly pestanas = PESTANAS.filter((p) => this.conServidor || !p.servidor);
}
