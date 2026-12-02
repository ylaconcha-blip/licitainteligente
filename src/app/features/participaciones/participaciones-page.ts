import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AiRequest } from '../../core/ai/ai-request';
import { Prompts } from '../../core/ai/prompts';
import { ResultadoParticipacion } from '../../domain/participacion';
import { AiResult } from '../../shared/ui/ai-result';
import { EmpresasStore } from '../../state/empresas.store';
import { LicitacionesStore } from '../../state/licitaciones.store';
import { ParticipacionesStore } from '../../state/participaciones.store';

@Component({
  selector: 'app-participaciones-page',
  imports: [ReactiveFormsModule, AiResult],
  providers: [AiRequest],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './participaciones-page.html',
})
export class ParticipacionesPage implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly licitaciones = inject(LicitacionesStore);
  private readonly empresas = inject(EmpresasStore);
  protected readonly store = inject(ParticipacionesStore);
  protected readonly ia = inject(AiRequest);

  /** Query param `?codigo=` para precargar desde el detalle de una licitación. */
  readonly codigo = input<string>();

  protected readonly etiquetas: Record<ResultadoParticipacion, string> = {
    pending: 'Pendiente',
    won: 'Ganada',
    lost: 'Perdida',
  };

  protected readonly form = this.fb.group({
    codigo: [''],
    nombre: [''],
    organismo: [''],
    monto: [''],
    resultado: ['pending' as ResultadoParticipacion],
    puntaje: [''],
    notas: [''],
  });

  ngOnInit(): void {
    const l = this.licitaciones.analizadas().find((x) => x.codigo === this.codigo());
    if (l) {
      this.form.patchValue({
        codigo: l.codigo,
        nombre: l.nombre,
        organismo: l.organismo,
        monto: l.montoEstimado ? String(l.montoEstimado) : '',
      });
    } else if (this.codigo()) {
      this.form.patchValue({ codigo: this.codigo() });
    }
  }

  protected registrar(): void {
    this.store.registrar(this.form.getRawValue());
    this.form.reset();
    if (this.store.delaEmpresa().length >= 2) {
      void this.ia.ejecutar(
        Prompts.aprendizaje(this.empresas.activa(), this.store.delaEmpresa()),
        300,
      );
    }
  }
}
