import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AiRequest } from '../../core/ai/ai-request';
import { Prompts } from '../../core/ai/prompts';
import { AnalizadorRiesgo } from '../../domain/analizador-riesgo';
import { ResultadoRiesgo } from '../../domain/licitacion';
import { EscalaRiesgo } from '../../domain/riesgo';
import { AiResult } from '../../shared/ui/ai-result';
import { RiskGauge } from '../../shared/ui/risk-gauge';
import { RadarStore } from '../../state/radar.store';

type Pestana = 'licitacion' | 'mapa' | 'metodologia';

interface Evaluacion {
  readonly titulo: string;
  readonly duro: ResultadoRiesgo;
  readonly indice: number;
  readonly senalesIa: readonly string[];
}

@Component({
  selector: 'app-riesgo-page',
  imports: [ReactiveFormsModule, RiskGauge, AiResult],
  providers: [AiRequest],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './riesgo-page.html',
})
export class RiesgoPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly analizador = inject(AnalizadorRiesgo);
  protected readonly radar = inject(RadarStore);
  protected readonly ia = inject(AiRequest);

  protected readonly pestana = signal<Pestana>('licitacion');
  protected readonly evaluacion = signal<Evaluacion | null>(null);
  protected readonly escala = EscalaRiesgo;

  protected readonly form = this.fb.group({
    nombre: [''],
    organismo: [''],
    monto: [''],
    dias: [0],
    tipo: [''],
    reclamos: [0],
    convocatoria: ['1'],
    oferentes: [0],
    bases: [''],
    adjudicado: [''],
  });

  protected async evaluar(): Promise<void> {
    const v = this.form.getRawValue();
    if (!v.nombre && !v.organismo) return;
    // 🟡 Datos duros con la misma regla que las tarjetas del Top.
    const duro = this.analizador.analizar({
      reclamos: v.reclamos,
      diasCierre: v.dias,
      tipo: v.tipo,
      convocatoria: v.convocatoria === '0' ? 0 : 1,
      oferentes: v.oferentes,
    });
    const datos = `"${v.nombre || v.organismo}"|${v.organismo}|${v.tipo}|$${v.monto}|${v.dias}d|rec:${v.reclamos}|${v.convocatoria === '0' ? 'cerrada' : 'abierta'}|${v.oferentes}of|adj:${v.adjudicado || '-'}`;
    const texto = await this.ia.ejecutar(
      Prompts.riesgoManual(datos, duro.score, duro.senales, v.bases.substring(0, 2000)),
      380,
    );
    const indice = Number(/INDICE:\s*(\d+)/i.exec(texto)?.[1] ?? Math.max(duro.score, 20));
    const senalesIa = (/SENALES:([\s\S]*?)(?:RECOMENDACION:|$)/i.exec(texto)?.[1] ?? '')
      .split('\n')
      .map((s) => s.replace(/^[-•*\d.]\s*/, '').trim())
      .filter((s) => s.length > 2);
    if (texto && v.organismo) this.radar.registrar(v.organismo, indice);
    this.evaluacion.set({ titulo: v.nombre || v.organismo, duro, indice, senalesIa });
  }
}
