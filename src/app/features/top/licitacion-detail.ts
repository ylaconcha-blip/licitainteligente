import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AiRequest } from '../../core/ai/ai-request';
import { Prompts } from '../../core/ai/prompts';
import { LicitacionAnalizada } from '../../domain/licitacion';
import { EscalaRiesgo } from '../../domain/riesgo';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { AiResult } from '../../shared/ui/ai-result';
import { DataItem, Tono } from '../../shared/ui/data-item';
import { SourceLegend } from '../../shared/ui/source-badge';
import { EmpresasStore } from '../../state/empresas.store';

@Component({
  selector: 'app-licitacion-detail',
  imports: [DatePipe, RouterLink, ClpPipe, DataItem, SourceLegend, AiResult],
  providers: [AiRequest],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './licitacion-detail.html',
})
export class LicitacionDetail {
  protected readonly ia = inject(AiRequest);
  private readonly empresas = inject(EmpresasStore);

  readonly licitacion = input.required<LicitacionAnalizada>();

  /** Código de la licitación para la que se pidió la predicción (el componente se reutiliza al cambiar de selección). */
  private readonly prediccionDe = signal('');
  protected readonly prediccionVigente = computed(
    () => this.prediccionDe() === this.licitacion().codigo,
  );

  protected readonly urlPortal = computed(
    () =>
      `https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=${encodeURIComponent(this.licitacion().codigo)}`,
  );
  protected readonly nivelRiesgo = computed(() =>
    EscalaRiesgo.nivel(this.licitacion().riesgo.score),
  );
  protected readonly concentracion = computed(() => {
    const ruts =
      this.licitacion()
        .detalle?.items.map((i) => i.rutProveedor)
        .filter(Boolean) ?? [];
    return ruts.length > 2 && new Set(ruts).size === 1;
  });
  protected readonly tonoCierre = computed<Tono>(() => {
    const d = this.licitacion().diasCierre;
    if (d <= 0) return '';
    return d <= 5 ? 'red' : d <= 10 ? 'amber' : 'green';
  });

  protected siNo(v: number | null): string {
    return v === 1 ? 'Sí' : v === 0 ? 'No' : '—';
  }

  protected predecir(): void {
    this.prediccionDe.set(this.licitacion().codigo);
    void this.ia.ejecutar(
      Prompts.prediccionLicitacion(this.licitacion(), this.empresas.activa()),
      380,
    );
  }
}
