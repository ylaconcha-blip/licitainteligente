import { Pipe, PipeTransform } from '@angular/core';

/** 18500000 → "$18.5M". Cero o vacío → texto alternativo. */
@Pipe({ name: 'millones' })
export class MillonesPipe implements PipeTransform {
  transform(valor: number | null | undefined, siVacio = 'Sin monto'): string {
    return valor && valor > 0 ? `$${(valor / 1e6).toFixed(1)}M` : siVacio;
  }
}
