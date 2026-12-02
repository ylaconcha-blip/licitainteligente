import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { CompraAgilStore } from '../../state/compra-agil.store';

/** 🟡 Competidores y precios calculados sobre el historial local. */
@Component({
  selector: 'app-compra-agil-analisis',
  imports: [ClpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compra-agil-analisis.html',
})
export class CompraAgilAnalisis {
  protected readonly store = inject(CompraAgilStore);
  protected readonly keyword = signal('');
  protected readonly competidores = computed(() => this.store.competidores(this.keyword()));
  protected readonly maximo = computed(() => this.competidores()[0]?.adjudicaciones ?? 1);
  protected readonly precios = computed(() => this.store.precios(this.keyword()));
  protected readonly muestras = computed(
    () => this.store.delKeyword(this.keyword()).filter((a) => a.ganador).length,
  );

  protected elegir(ev: Event): void {
    this.keyword.set((ev.target as HTMLSelectElement).value);
  }

  protected exportar(): void {
    const blob = new Blob(['﻿' + this.store.exportarCsv()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'compra_agil_historial.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  protected borrar(): void {
    if (confirm('¿Borrar el historial de Compra Ágil guardado en este navegador?'))
      this.store.borrarHistorial();
  }
}
