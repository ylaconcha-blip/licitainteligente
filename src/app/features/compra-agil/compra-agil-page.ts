import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { SettingsStore } from '../../core/settings.store';
import { listarKeywords } from '../../domain/empresa';
import { CompraAgilStore } from '../../state/compra-agil.store';
import { EmpresasStore } from '../../state/empresas.store';
import { CompraAgilActivas } from './compra-agil-activas';
import { CompraAgilCompetidores } from './compra-agil-competidores';
import { CompraAgilHistorial } from './compra-agil-historial';

type Pestana = 'activas' | 'historial' | 'competidores';

@Component({
  selector: 'app-compra-agil-page',
  imports: [ReactiveFormsModule, CompraAgilActivas, CompraAgilHistorial, CompraAgilCompetidores],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compra-agil-page.html',
})
export class CompraAgilPage {
  private readonly empresas = inject(EmpresasStore);
  protected readonly settings = inject(SettingsStore);
  protected readonly store = inject(CompraAgilStore);

  protected readonly pestana = signal<Pestana>('activas');
  protected readonly keywordElegida = signal('');
  protected readonly keywords = computed(() => listarKeywords(this.empresas.activa()));
  protected readonly formProxy = new FormGroup({
    proxy: new FormControl(this.settings.proxyCompraAgil(), { nonNullable: true }),
  });

  protected elegirKeyword(k: string): void {
    this.keywordElegida.set(k);
    this.store.filtroTexto.set(k);
  }

  protected guardarProxy(): void {
    const proxy = this.formProxy.controls.proxy;
    this.settings.setProxyCompraAgil(proxy.value);
    proxy.setValue(this.settings.proxyCompraAgil());
  }
}
