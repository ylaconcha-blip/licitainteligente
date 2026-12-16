import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Signal,
  computed,
  effect,
  inject,
} from '@angular/core';
import { LayoutStore } from '../../core/layout.store';
import { SettingsStore, VistaFicha } from '../../core/settings.store';

/**
 * Para listas con ficha (Top, Compra Ágil): dice si la ficha va en el panel lateral fijo y,
 * mientras haya una abierta ahí, le hace espacio a la derecha. Llamar en el constructor.
 */
export function usarFichaLateral(abierta: Signal<boolean>): Signal<boolean> {
  const layout = inject(LayoutStore);
  const settings = inject(SettingsStore);
  const lateral = computed(() => layout.pantallaAncha() && settings.vistaFicha() === 'lateral');
  effect(() => layout.fichaLateralAbierta.set(lateral() && abierta()));
  inject(DestroyRef).onDestroy(() => layout.fichaLateralAbierta.set(false));
  return lateral;
}

/**
 * Código de la tarjeta a la que llevan ↑ / ↓ con una ficha abierta, o null si la tecla no
 * corresponde (otra tecla, foco en un campo, sin ficha abierta o en un extremo de la lista).
 */
export function codigoConFlechas(
  evento: KeyboardEvent,
  codigos: readonly string[],
  actual: string | null | undefined,
): string | null {
  if (!actual || (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp')) return null;
  if (evento.target instanceof HTMLElement && evento.target.closest('input, textarea, select'))
    return null;
  const i = codigos.indexOf(actual);
  const siguiente = i < 0 ? undefined : codigos[i + (evento.key === 'ArrowDown' ? 1 : -1)];
  if (!siguiente) return null;
  evento.preventDefault();
  return siguiente;
}

/** Lleva el foco y la vista a una tarjeta, para que no queden dos marcadas. */
export function enfocarTarjeta(id: string): void {
  const tarjeta = document.getElementById(id);
  const boton = tarjeta?.matches('button') ? tarjeta : tarjeta?.querySelector('button');
  boton?.focus({ preventScroll: true });
  tarjeta?.scrollIntoView({ block: 'nearest' });
}

/** Botones para elegir dónde abrir la ficha; solo aparecen si la pantalla da para ponerla al lado. */
@Component({
  selector: 'app-vista-ficha',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pantallaAncha()) {
      <div class="filters" role="group" aria-label="Dónde abrir la ficha">
        @for (v of vistas; track v.valor) {
          <button
            type="button"
            class="chip"
            [class.active]="settings.vistaFicha() === v.valor"
            [attr.aria-pressed]="settings.vistaFicha() === v.valor"
            (click)="settings.setVistaFicha(v.valor)"
          >
            {{ v.texto }}
          </button>
        }
      </div>
    }
  `,
})
export class VistaFichaSelector {
  protected readonly settings = inject(SettingsStore);
  protected readonly pantallaAncha = inject(LayoutStore).pantallaAncha;
  protected readonly vistas: readonly { valor: VistaFicha; texto: string }[] = [
    { valor: 'lateral', texto: 'Ficha al lado' },
    { valor: 'en-lista', texto: 'Ficha bajo la tarjeta' },
  ];
}
