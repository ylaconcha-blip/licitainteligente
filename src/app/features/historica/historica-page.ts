import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AiRequest } from '../../core/ai/ai-request';
import { Prompts } from '../../core/ai/prompts';
import { mensajeDeError } from '../../core/http/errors';
import { AdjudicacionOcds } from '../../domain/adjudicacion-ocds';
import { listarKeywords } from '../../domain/empresa';
import { ClpPipe } from '../../shared/pipes/clp.pipe';
import { MillonesPipe } from '../../shared/pipes/millones.pipe';
import { AiResult } from '../../shared/ui/ai-result';
import { Loading } from '../../shared/ui/loading';
import { EmpresasStore } from '../../state/empresas.store';
import { HistoricoOcdsStore } from '../../state/historico-ocds.store';

type Pestana = 'buscar' | 'competidores' | 'precios';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

/** Inteligencia histórica (OCDS). Módulo en revisión: ver HistoricoOcdsStore. */
@Component({
  selector: 'app-historica-page',
  imports: [ReactiveFormsModule, AiResult, Loading, ClpPipe, MillonesPipe],
  providers: [AiRequest],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './historica-page.html',
})
export class HistoricaPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly empresas = inject(EmpresasStore);
  protected readonly store = inject(HistoricoOcdsStore);
  protected readonly ia = inject(AiRequest);

  protected readonly pestana = signal<Pestana>('buscar');
  protected readonly resultados = signal<readonly AdjudicacionOcds[] | null>(null);
  protected readonly error = signal('');
  protected readonly meses = MESES;
  protected readonly anios = (() => {
    const actual = new Date().getFullYear();
    return [actual, actual - 1, actual - 2];
  })();

  protected readonly form = this.fb.group({
    keyword: ['', Validators.required],
    anio: [new Date().getFullYear()],
    mes: [new Date().getMonth() + 1],
  });

  protected readonly resumen = computed(() => {
    const r = this.resultados() ?? [];
    const ganadores = new Map<string, { nombre: string; rut: string; n: number; monto: number }>();
    for (const a of r.filter((x) => x.ganador)) {
      const g = ganadores.get(a.ganador) ?? {
        nombre: a.ganador,
        rut: a.rutGanador,
        n: 0,
        monto: 0,
      };
      g.n++;
      g.monto += a.monto;
      ganadores.set(a.ganador, g);
    }
    return {
      total: r.length,
      conOcds: r.filter((a) => a.ganador).length,
      montoTotal: r.reduce((s, a) => s + (a.monto > 0 ? a.monto : 0), 0),
      proveedores: ganadores.size,
      top: [...ganadores.values()].sort((a, b) => b.n - a.n).slice(0, 5),
    };
  });

  protected usarKeywordsEmpresa(): void {
    this.form.controls.keyword.setValue(
      listarKeywords(this.empresas.activa()).slice(0, 3).join(', '),
    );
  }

  protected async buscar(): Promise<void> {
    if (this.form.invalid) return;
    const { keyword, anio, mes } = this.form.getRawValue();
    this.error.set('');
    this.ia.limpiar();
    try {
      this.resultados.set(await this.store.buscar(keyword, Number(anio), Number(mes)));
    } catch (e) {
      this.error.set(mensajeDeError(e));
    }
  }

  protected analizar(): void {
    const kw = this.form.controls.keyword.value;
    void this.ia.ejecutar(Prompts.mercadoOcds(kw, this.empresas.activa(), this.store.cache()), 450);
  }
}
