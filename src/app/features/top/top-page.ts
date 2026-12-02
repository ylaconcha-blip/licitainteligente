import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { APP_CONFIG } from '../../core/config/app-config';
import { SubrubroCatalogo } from '../../domain/subrubros';
import { Loading } from '../../shared/ui/loading';
import { FiltroLista, LicitacionesStore, ModoLista } from '../../state/licitaciones.store';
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
  protected readonly porCargar = this.config.topVigentes + this.config.topRecientes;

  protected readonly chips = computed<readonly Chip[]>(() => [
    { filtro: 'todos', texto: `Todos (${this.store.analizadas().length})`, clase: '' },
    ...this.store.conteoSubrubros().map((s) => {
      const sr = SubrubroCatalogo.porId(s.id);
      return {
        filtro: `subrubro:${s.id}` as const,
        texto: `${sr?.label ?? s.id} (${s.cantidad})`,
        clase: sr ? `${sr.tono}-chip` : '',
      };
    }),
    { filtro: 'alertas', texto: 'Con alerta', clase: '' },
    { filtro: 'riesgo', texto: 'Riesgo detectado', clase: '' },
  ]);

  protected cambiarModo(ev: Event): void {
    this.store.modo.set((ev.target as HTMLSelectElement).value as ModoLista);
  }

  protected cargarMas(): void {
    void this.store.cargarDetalles(15);
  }
}
