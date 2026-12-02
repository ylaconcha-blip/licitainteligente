import { Pipe, PipeTransform } from '@angular/core';

const formato = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });

/** 18500000 → "$18.500.000". Cero o vacío → "—". */
@Pipe({ name: 'clp' })
export class ClpPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    return valor && valor > 0 ? `$${formato.format(Math.round(valor))}` : '—';
  }
}
