import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { BasesStore } from '../../state/bases.store';
import { HistorialStore } from '../../state/historial.store';
import { FichaBasesView } from './ficha-bases';

/** Módulo 1: sube las bases y obtén la ficha con citas. Corre en el servidor local. */
@Component({
  selector: 'app-bases-page',
  imports: [DatePipe, FichaBasesView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bases-page.html',
})
export class BasesPage implements OnInit {
  protected readonly store = inject(BasesStore);
  protected readonly historial = inject(HistorialStore);
  protected readonly arrastrando = signal(false);
  /** ?codigo=… desde el detalle de una licitación. */
  readonly codigo = input<string>();

  constructor() {
    effect(() => {
      const c = this.codigo();
      if (c) this.store.codigo.set(c);
    });
  }

  ngOnInit(): void {
    void this.store.verificar();
  }

  protected alSoltar(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(false);
    this.store.agregar([...(ev.dataTransfer?.files ?? [])]);
  }

  protected alElegir(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    this.store.agregar([...(input.files ?? [])]);
    input.value = '';
  }

  protected cambiarCodigo(ev: Event): void {
    this.store.codigo.set((ev.target as HTMLInputElement).value);
  }
}
