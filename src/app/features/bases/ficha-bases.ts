import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { Expediente, ItemTexto } from '../../domain/ficha-bases';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { FuenteCita } from '../../shared/ui/fuente-cita';

/** Ficha del Módulo 1: cada dato con su cita, página y verificación. */
@Component({
  selector: 'app-ficha-bases',
  imports: [DatePipe, DecimalPipe, ClpPipe, FuenteCita],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ficha-bases.html',
})
export class FichaBasesView {
  readonly expediente = input.required<Expediente>();

  protected readonly copiada = signal<number | null>(null);
  protected readonly ficha = computed(() => this.expediente().ficha);
  protected readonly alertas = computed(() =>
    this.expediente().validaciones.filter((v) => v.nivel !== 'ok'),
  );
  protected readonly correctas = computed(() =>
    this.expediente().validaciones.filter((v) => v.nivel === 'ok'),
  );
  protected readonly pesoTotal = computed(() =>
    this.ficha().criterios.reduce((s, c) => s + (c.peso ?? 0), 0),
  );
  protected readonly grupos = computed<{ titulo: string; items: readonly ItemTexto[] }[]>(() => {
    const f = this.ficha();
    return [
      { titulo: 'Plazos', items: f.plazos },
      { titulo: 'Entrega', items: f.entrega },
      { titulo: 'Multas', items: f.multas },
      { titulo: 'Garantías', items: f.garantias },
      { titulo: 'Quedas fuera de bases si…', items: f.exclusiones },
    ];
  });

  protected async copiar(texto: string, i: number): Promise<void> {
    try {
      await navigator.clipboard.writeText(texto);
      this.copiada.set(i);
    } catch {
      this.copiada.set(null);
    }
  }
}
