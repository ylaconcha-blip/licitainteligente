import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { urlLicitacion } from '../../domain/guardada';
import { LicitacionAnalizada } from '../../domain/licitacion';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { DataItem, Tono } from '../../shared/ui/data-item';
import { BotonGuardar } from '../../shared/ui/boton-guardar';
import { SourceLegend } from '../../shared/ui/source-badge';
import { GuardadasStore } from '../../state/guardadas.store';

/** Ficha de una licitación: solo datos reales de la API (🟢) o "no disponible" (⚪). */
@Component({
  selector: 'app-licitacion-detail',
  imports: [DatePipe, RouterLink, ClpPipe, DataItem, SourceLegend, BotonGuardar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './licitacion-detail.html',
})
export class LicitacionDetail {
  protected readonly guardadas = inject(GuardadasStore);
  protected readonly conServidor = inject(APP_CONFIG).conServidor;
  readonly licitacion = input.required<LicitacionAnalizada>();
  readonly cerrar = output<void>();

  protected readonly urlPortal = computed(() => urlLicitacion(this.licitacion().codigo));
  protected readonly tonoCierre = computed<Tono>(() => {
    const d = this.licitacion().diasCierre;
    if (d <= 0) return '';
    return d <= 5 ? 'red' : d <= 10 ? 'amber' : 'green';
  });

  protected siNo(v: number | null): string {
    return v === 1 ? 'Sí' : v === 0 ? 'No' : '—';
  }
}
