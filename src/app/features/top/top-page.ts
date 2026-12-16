import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { APP_CONFIG } from '../../core/config/app-config';
import {
  VistaFichaSelector,
  codigoConFlechas,
  enfocarTarjeta,
  usarFichaLateral,
} from '../../shared/ui/ficha-lateral';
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
  imports: [LicitacionCard, LicitacionDetail, Loading, VistaFichaSelector],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './top-page.html',
  host: { '(document:keydown)': 'navegar($event)' },
})
export class TopPage {
  protected readonly store = inject(LicitacionesStore);
  protected readonly config = inject(APP_CONFIG);
  protected readonly guardadas = inject(GuardadasStore);
  protected readonly opcionesTop = OPCIONES_TOP;
  /** La ficha va al lado de la lista (pantalla ancha y preferencia del usuario). */
  protected readonly lateral = usarFichaLateral(computed(() => !!this.store.seleccionada()));

  /** ↑ ↓ pasan a la licitación anterior o siguiente con la ficha abierta. */
  protected navegar(evento: KeyboardEvent): void {
    const codigo = codigoConFlechas(
      evento,
      this.store.visibles().map((l) => l.codigo),
      this.store.seleccionada()?.codigo,
    );
    if (!codigo) return;
    void this.store.seleccionar(codigo);
    enfocarTarjeta(`licitacion-${codigo}`);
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
