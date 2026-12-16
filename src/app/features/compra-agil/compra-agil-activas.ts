import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CompraAgilDetalle, REGIONES } from '../../domain/compra-agil';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import {
  VistaFichaSelector,
  codigoConFlechas,
  enfocarTarjeta,
  usarFichaLateral,
} from '../../shared/ui/ficha-lateral';
import { Loading } from '../../shared/ui/loading';
import { ScoreBar, claseScore } from '../../shared/ui/score-bar';
import { CompraAgilPuntuada, CompraAgilStore } from '../../state/compra-agil.store';
import { GuardadasStore } from '../../state/guardadas.store';
import { CompraAgilDetalleView } from './compra-agil-detalle';

/** Compras Ágiles abiertas. El barrido ocurre solo al abrir esta vista. */
@Component({
  selector: 'app-compra-agil-activas',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    ClpPipe,
    Loading,
    ScoreBar,
    CompraAgilDetalleView,
    VistaFichaSelector,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compra-agil-activas.html',
  host: { '(document:keydown)': 'navegar($event)' },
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
  /** La ficha va al lado de la lista (pantalla ancha y preferencia del usuario). */
  protected readonly lateral = usarFichaLateral(computed(() => !!this.seleccion()));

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

  protected cerrar(): void {
    this.seleccion.set(null);
  }

  /** ↑ ↓ pasan a la compra anterior o siguiente con la ficha abierta. */
  protected navegar(evento: KeyboardEvent): void {
    const lista = this.store.visibles();
    const codigo = codigoConFlechas(
      evento,
      lista.map((ca) => ca.codigo),
      this.seleccion()?.compra.codigo,
    );
    const siguiente = lista.find((ca) => ca.codigo === codigo);
    if (!siguiente) return;
    void this.seleccionar(siguiente);
    enfocarTarjeta(`compra-agil-${siguiente.codigo}`);
  }

  /** Abre la ficha de una compra (o la cierra si ya estaba abierta) y trae su detalle. */
  protected async seleccionar(ca: CompraAgilPuntuada): Promise<void> {
    if (this.seleccion()?.compra.codigo === ca.codigo) {
      this.cerrar();
      return;
    }
    this.seleccion.set({ compra: ca, detalle: null, cargando: true });
    const detalle = await this.store.detalle(ca.codigo).catch((): null => null);
    if (this.seleccion()?.compra.codigo === ca.codigo)
      this.seleccion.set({ compra: ca, detalle, cargando: false });
  }
}
