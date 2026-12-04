import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { Fuente } from '../../domain/ficha-bases';

const MARCAS = {
  verificada: { icono: '✓', clase: 'ok-text', texto: 'Cita encontrada en el documento' },
  'no-encontrada': {
    icono: '⚠',
    clase: 'risk-text',
    texto: 'La cita no aparece tal cual en el documento: revísala',
  },
  escaneado: {
    icono: '◐',
    clase: 'muted',
    texto: 'Página escaneada: el modelo la leyó como imagen; la cita no se puede verificar sola',
  },
  'sin-cita': { icono: '—', clase: 'faint', texto: 'No aparece en los documentos' },
} as const;

/** Página, archivo y verificación de un dato; al pulsar muestra la cita textual. */
@Component({
  selector: 'app-fuente',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let f = fuente();
    @if (f.cita) {
      <button
        type="button"
        class="fuente"
        [title]="marca().texto"
        [attr.aria-expanded]="abierta()"
        (click)="abierta.set(!abierta())"
      >
        <span [class]="marca().clase">{{ marca().icono }}</span>
        {{ f.pagina ? 'p. ' + f.pagina : 'Excel' }} · {{ corto() }}
      </button>
      @if (abierta()) {
        <blockquote class="cita">«{{ f.cita }}»</blockquote>
      }
    } @else {
      <span class="fuente faint" [title]="marca().texto">— no aparece</span>
    }
  `,
})
export class FuenteCita {
  readonly fuente = input.required<Fuente>();
  protected readonly abierta = signal(false);
  protected readonly marca = computed(() => MARCAS[this.fuente().verificacion ?? 'sin-cita']);
  protected readonly corto = computed(() => {
    const n = this.fuente()
      .archivo.replace(/\.(pdf|xlsx)$/i, '')
      .replace(/[_-]+/g, ' ');
    return n.length > 28 ? `${n.slice(0, 26)}…` : n;
  });
}
