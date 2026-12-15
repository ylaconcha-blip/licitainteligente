import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
} from '@angular/core';
import { APP_CONFIG } from '../../core/config/app-config';
import { LayoutStore } from '../../core/layout.store';
import { SettingsStore, VistaFicha } from '../../core/settings.store';
import { Loading } from '../../shared/ui/loading';
import { GuardadasStore } from '../../state/guardadas.store';
import { FiltroLista, LicitacionesStore, OPCIONES_TOP } from '../../state/licitaciones.store';
import { LicitacionCard } from './licitacion-card';
import { LicitacionDetail } from './licitacion-detail';

interface Chip {
  readonly filtro: FiltroLista;
  readonly texto: string;
  readonly clase: string;
}

@Component({
  selector: 'app-top-page',
  imports: [LicitacionCard, LicitacionDetail, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './top-page.html',
  host: { '(document:keydown)': 'navegar($event)' },
})
export class TopPage {
  protected readonly store = inject(LicitacionesStore);
  protected readonly config = inject(APP_CONFIG);
  protected readonly guardadas = inject(GuardadasStore);
  protected readonly opcionesTop = OPCIONES_TOP;
  protected readonly settings = inject(SettingsStore);
  private readonly layout = inject(LayoutStore);

  /** Se puede elegir dónde abrir la ficha solo si la pantalla da para ponerla al lado. */
  protected readonly pantallaAncha = this.layout.pantallaAncha;
  protected readonly lateral = computed(
    () => this.layout.pantallaAncha() && this.settings.vistaFicha() === 'lateral',
  );
  protected readonly vistas: readonly { valor: VistaFicha; texto: string }[] = [
    { valor: 'lateral', texto: 'Ficha al lado' },
    { valor: 'en-lista', texto: 'Ficha bajo la tarjeta' },
  ];

  constructor() {
    effect(() => this.layout.anchoCompleto.set(this.lateral()));
    inject(DestroyRef).onDestroy(() => this.layout.anchoCompleto.set(false));
  }

  /** ↑ ↓ pasan a la licitación anterior o siguiente con la ficha abierta (fuera de campos). */
  protected navegar(evento: KeyboardEvent): void {
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
    if (evento.target instanceof HTMLElement && evento.target.closest('input, textarea, select'))
      return;
    const actual = this.store.seleccionada();
    if (!actual) return;
    const lista = this.store.visibles();
    const i = lista.findIndex((l) => l.codigo === actual.codigo);
    const siguiente = lista[i + (evento.key === 'ArrowDown' ? 1 : -1)];
    if (!siguiente) return;
    evento.preventDefault();
    void this.store.seleccionar(siguiente.codigo);
    // El foco sigue a la selección, para que no queden dos tarjetas marcadas.
    const tarjeta = document.getElementById(`licitacion-${siguiente.codigo}`);
    tarjeta?.querySelector('button')?.focus({ preventScroll: true });
    tarjeta?.scrollIntoView({ block: 'nearest' });
  }

  protected readonly chips = computed<readonly Chip[]>(() => [
    {
      filtro: 'todos',
      texto: `Todas (${this.store.modo() === 'todas' ? this.store.analizadas().length : this.store.afines().length})`,
      clase: '',
    },
    ...this.store.conteoConceptos().map((c) => ({
      filtro: `concepto:${c.nombre}` as const,
      texto: `${c.nombre} (${c.cantidad})`,
      clase: `prioridad-${c.prioridad}`,
    })),
  ]);

  protected cargarMas(): void {
    void this.store.cargarDetalles(15);
  }
}
