import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AiRequest } from '../../core/ai/ai-request';
import { Prompts } from '../../core/ai/prompts';
import { mensajeDeError } from '../../core/http/errors';
import { REGIONES } from '../../domain/compra-agil';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { AiResult } from '../../shared/ui/ai-result';
import { Loading } from '../../shared/ui/loading';
import { CompraAgilStore, ResultadoHistorial } from '../../state/compra-agil.store';
import { EmpresasStore } from '../../state/empresas.store';

@Component({
  selector: 'app-compra-agil-historial',
  imports: [ReactiveFormsModule, ClpPipe, AiResult, Loading],
  providers: [AiRequest],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compra-agil-historial.html',
})
export class CompraAgilHistorial {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly empresas = inject(EmpresasStore);
  protected readonly store = inject(CompraAgilStore);
  protected readonly ia = inject(AiRequest);

  /** Keyword elegida en los chips de la página. */
  readonly keyword = input('');

  protected readonly regiones = Object.entries(REGIONES);
  protected readonly resultado = signal<ResultadoHistorial | null>(null);
  protected readonly error = signal('');
  protected readonly form = this.fb.group({
    keyword: ['', Validators.required],
    dias: [90],
    region: [''],
    maxDetalles: [15],
  });

  protected readonly filas = computed(() => {
    const r = this.resultado();
    return r ? this.store.historial().filter((a) => a.keywords.includes(r.keyword)) : [];
  });

  protected usarKeyword(): void {
    if (this.keyword()) this.form.controls.keyword.setValue(this.keyword());
  }

  protected async buscar(): Promise<void> {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.error.set('');
    this.ia.limpiar();
    try {
      this.resultado.set(
        await this.store.buscarHistorial(
          v.keyword.trim(),
          Number(v.dias),
          v.region,
          Number(v.maxDetalles),
        ),
      );
    } catch (e) {
      this.error.set(mensajeDeError(e));
    }
  }

  protected analizar(): void {
    const r = this.resultado();
    if (!r) return;
    const filas = this.filas();
    const montos = filas.map((a) => a.montoGanador).filter((m) => m > 0);
    const promedio = montos.length ? montos.reduce((s, x) => s + x, 0) / montos.length : 0;
    void this.ia.ejecutar(
      Prompts.mercadoCompraAgil(
        r.keyword,
        this.empresas.activa(),
        filas.length,
        promedio,
        this.store.competidores(r.keyword),
      ),
      420,
    );
  }
}
