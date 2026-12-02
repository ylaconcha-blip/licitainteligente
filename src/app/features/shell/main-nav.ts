import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface Pestana {
  readonly ruta: string;
  readonly texto: string;
}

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
  protected readonly pestanas: readonly Pestana[] = [
    { ruta: '/top', texto: 'Top Licitaciones' },
    { ruta: '/empresas', texto: 'Mis empresas' },
    { ruta: '/riesgo', texto: 'Radar de Riesgo' },
    { ruta: '/participaciones', texto: 'Participaciones' },
    { ruta: '/alertas', texto: 'Alertas' },
    { ruta: '/mapa', texto: 'Mapa organismos' },
    { ruta: '/bases', texto: 'Bases PDF' },
    { ruta: '/historica', texto: 'Inteligencia histórica' },
    { ruta: '/compra-agil', texto: 'Compra Ágil' },
  ];
}
