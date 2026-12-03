import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CompraAgilDetalle, REGIONES } from '../../domain/compra-agil';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { Loading } from '../../shared/ui/loading';
import { ScoreBar, claseScore } from '../../shared/ui/score-bar';
import { CompraAgilPuntuada, CompraAgilStore } from '../../state/compra-agil.store';
import { GuardadasStore } from '../../state/guardadas.store';
import { CompraAgilDetalleView } from './compra-agil-detalle';

/** Compras Ágiles abiertas. El barrido ocurre solo al abrir esta vista. */
@Component({
  selector: 'app-compra-agil-activas',
  imports: [DatePipe, ClpPipe, Loading, ScoreBar, CompraAgilDetalleView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compra-agil-activas.html',
})
export class CompraAgilActivas implements OnInit {
  protected readonly store = inject(CompraAgilStore);
  protected readonly guardadas = inject(GuardadasStore);
  protected readonly regiones = Object.entries(REGIONES);
  protected readonly claseScore = claseScore;
  protected readonly seleccion = signal<{
    compra: CompraAgilPuntuada;
    detalle: CompraAgilDetalle | null;
    cargando: boolean;
  } | null>(null);

  ngOnInit(): void {
    void this.store.barrerSiCorresponde();
  }

  protected cambiarRegion(ev: Event): void {
    this.seleccion.set(null);
    this.store.cambiarRegion((ev.target as HTMLSelectElement).value);
  }

  protected filtrar(ev: Event): void {
    this.store.filtroTexto.set((ev.target as HTMLInputElement).value);
  }

  protected alternarSolo(ev: Event): void {
    this.store.soloRelevantes.set((ev.target as HTMLSelectElement).value === 'rel');
  }

  protected async seleccionar(ca: CompraAgilPuntuada): Promise<void> {
    this.seleccion.set({ compra: ca, detalle: null, cargando: true });
    const detalle = await this.store.detalle(ca.codigo).catch((): null => null);
    if (this.seleccion()?.compra.codigo === ca.codigo)
      this.seleccion.set({ compra: ca, detalle, cargando: false });
  }
}
