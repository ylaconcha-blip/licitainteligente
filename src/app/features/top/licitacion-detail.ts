import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LicitacionAnalizada } from '../../domain/licitacion';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { DataItem, Tono } from '../../shared/ui/data-item';
import { SourceLegend } from '../../shared/ui/source-badge';

/** Ficha de una licitación: solo datos reales de la API (🟢) o "no disponible" (⚪). */
@Component({
  selector: 'app-licitacion-detail',
  imports: [DatePipe, RouterLink, ClpPipe, DataItem, SourceLegend],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './licitacion-detail.html',
})
export class LicitacionDetail {
  readonly licitacion = input.required<LicitacionAnalizada>();

  protected readonly urlPortal = computed(
    () =>
      `https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=${encodeURIComponent(this.licitacion().codigo)}`,
  );
  protected readonly tonoCierre = computed<Tono>(() => {
    const d = this.licitacion().diasCierre;
    if (d <= 0) return '';
    return d <= 5 ? 'red' : d <= 10 ? 'amber' : 'green';
  });

  protected siNo(v: number | null): string {
    return v === 1 ? 'Sí' : v === 0 ? 'No' : '—';
  }
}
