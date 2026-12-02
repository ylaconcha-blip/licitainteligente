import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AiRequest } from '../../core/ai/ai-request';
import { Prompts } from '../../core/ai/prompts';
import { mensajeDeError } from '../../core/http/errors';
import { PdfTextExtractor } from '../../core/pdf/pdf-text-extractor';
import { AiResult } from '../../shared/ui/ai-result';
import { Loading } from '../../shared/ui/loading';
import { SourceLegend } from '../../shared/ui/source-badge';
import { EmpresasStore } from '../../state/empresas.store';

const MAX_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-bases-page',
  imports: [AiResult, Loading, SourceLegend],
  providers: [AiRequest],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bases-page.html',
  styles: `
    .pdf-drop.over {
      border-color: #378add;
    }
  `,
})
export class BasesPage {
  private readonly extractor = inject(PdfTextExtractor);
  private readonly empresas = inject(EmpresasStore);
  protected readonly ia = inject(AiRequest);

  protected readonly arrastrando = signal(false);
  protected readonly extrayendo = signal(false);
  protected readonly error = signal('');
  protected readonly archivo = signal<{
    nombre: string;
    caracteres: number;
    paginasLeidas: number;
    paginasTotales: number;
    recortado: boolean;
  } | null>(null);

  protected alSoltar(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(false);
    const f = ev.dataTransfer?.files[0];
    if (f) void this.analizar(f);
  }

  protected alElegir(ev: Event): void {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (f) void this.analizar(f);
  }

  private async analizar(f: File): Promise<void> {
    this.error.set('');
    this.archivo.set(null);
    this.ia.limpiar();
    if (f.size > MAX_BYTES) {
      this.error.set('El PDF supera 10 MB.');
      return;
    }
    this.extrayendo.set(true);
    try {
      const pdf = await this.extractor.extraer(f);
      if (pdf.texto.length < 50) {
        throw new Error('No se pudo extraer texto. El PDF puede ser una imagen escaneada.');
      }
      this.archivo.set({
        nombre: f.name,
        caracteres: pdf.texto.length,
        paginasLeidas: pdf.paginasLeidas,
        paginasTotales: pdf.paginasTotales,
        recortado: pdf.recortado,
      });
      this.extrayendo.set(false);
      const cobertura = `páginas 1 a ${pdf.paginasLeidas} de ${pdf.paginasTotales}`;
      await this.ia.ejecutar(Prompts.bases(this.empresas.activa(), pdf.texto, cobertura), 600);
    } catch (e) {
      this.error.set(`${mensajeDeError(e)}`);
    } finally {
      this.extrayendo.set(false);
    }
  }
}
