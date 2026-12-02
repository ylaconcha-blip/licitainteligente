import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MillonesPipe } from '../../shared/pipes/millones.pipe';
import { AlertasStore } from '../../state/alertas.store';
import { EmpresasStore } from '../../state/empresas.store';
import { LicitacionesStore } from '../../state/licitaciones.store';

@Component({
  selector: 'app-alertas-page',
  imports: [ReactiveFormsModule, RouterLink, MillonesPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alertas-page.html',
})
export class AlertasPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly store = inject(AlertasStore);
  private readonly empresas = inject(EmpresasStore);
  private readonly licitaciones = inject(LicitacionesStore);

  protected readonly activadas = computed(() =>
    this.licitaciones.analizadas().filter((l) => l.tieneAlerta),
  );

  protected readonly form = this.fb.group({
    keyword: ['', Validators.required],
    scoreMinimo: [50],
    montoMinimo: [0],
    montoMaximo: [999_999_999],
  });

  protected nombreEmpresa(id: string | null): string {
    return this.empresas.empresas().find((e) => e.id === id)?.nombre ?? 'Todas las empresas';
  }

  protected agregar(): void {
    if (this.form.invalid) return;
    this.store.agregar(this.form.getRawValue());
    this.form.controls.keyword.reset();
  }
}
