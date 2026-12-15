import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { APP_CONFIG } from '../../core/config/app-config';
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
})
export class TopPage {
  protected readonly store = inject(LicitacionesStore);
  protected readonly config = inject(APP_CONFIG);
  protected readonly guardadas = inject(GuardadasStore);
  protected readonly opcionesTop = OPCIONES_TOP;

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
