import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** Ancho desde el que la ficha de una licitación cabe al lado de la lista. */
const CONSULTA_ANCHA = '(min-width: 1100px)';

/** Estado del diseño de la página: tamaño de pantalla y si el contenido usa el ancho completo. */
@Injectable({ providedIn: 'root' })
export class LayoutStore {
  private readonly consulta = typeof matchMedia === 'function' ? matchMedia(CONSULTA_ANCHA) : null;

  /** La pantalla es lo bastante ancha para lista y ficha lado a lado. */
  readonly pantallaAncha = signal(this.consulta?.matches ?? false);
  /**
   * Hay una ficha abierta en el panel lateral fijo: el contenido se corre a la izquierda para
   * dejarle espacio, y el panel se queda a la vista aunque la lista se recorra.
   */
  readonly fichaLateralAbierta = signal(false);

  constructor() {
    const alCambiar = (e: MediaQueryListEvent) => this.pantallaAncha.set(e.matches);
    this.consulta?.addEventListener('change', alCambiar);
    inject(DestroyRef).onDestroy(() => this.consulta?.removeEventListener('change', alCambiar));
  }
}
