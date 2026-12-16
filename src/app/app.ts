import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LayoutStore } from './core/layout.store';
import { MainNav } from './features/shell/main-nav';
import { MetricsBar } from './features/shell/metrics-bar';
import { SettingsPanel } from './features/shell/settings-panel';
import { TopBar } from './features/shell/top-bar';
import { LicitacionesStore } from './state/licitaciones.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TopBar, SettingsPanel, MetricsBar, MainNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-bar />
    <main class="main" [class.con-ficha]="layout.fichaLateralAbierta()">
      <app-settings-panel />
      <app-metrics-bar />
      <app-main-nav />
      <section class="tab-content">
        <router-outlet />
      </section>
    </main>
  `,
})
export class App implements OnInit {
  private readonly licitaciones = inject(LicitacionesStore);
  protected readonly layout = inject(LayoutStore);

  ngOnInit(): void {
    void this.licitaciones.barrer();
  }
}
