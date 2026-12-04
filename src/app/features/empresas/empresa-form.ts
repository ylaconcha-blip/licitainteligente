import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { APP_CONFIG } from '../../core/config/app-config';
import { mensajeDeError } from '../../core/http/errors';
import { IaApi } from '../../data-access/ia.api';
import { EMPRESA_COLORES, Empresa, RUBROS } from '../../domain/empresa';
import { SubrubroCatalogo } from '../../domain/subrubros';

export type DatosEmpresa = Omit<Empresa, 'id'>;

/** Formulario de alta/edición de empresa. */
@Component({
  selector: 'app-empresa-form',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresa-form.html',
})
export class EmpresaForm implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly iaApi = inject(IaApi);
  protected readonly conServidor = inject(APP_CONFIG).conServidor;
  protected readonly generando = signal(false);
  protected readonly errorIa = signal('');

  readonly empresa = input<Empresa | null>(null);
  readonly colorSugerido = input<string>(EMPRESA_COLORES[0]);
  readonly guardar = output<DatosEmpresa>();
  readonly cancelar = output();

  protected readonly colores = EMPRESA_COLORES;
  protected readonly rubros = RUBROS;
  protected readonly subrubros = SubrubroCatalogo.todos;
  protected readonly seleccionados = signal<ReadonlySet<string>>(new Set());

  protected readonly form = this.fb.group({
    nombre: ['', Validators.required],
    rut: [''],
    descripcion: [''],
    experienciaAnios: [5, [Validators.min(0)]],
    montoMaximo: [50_000_000, [Validators.min(0)]],
    rubro: ['comunicaciones'],
    keywords: [''],
    exclusiones: [''],
    codigosOnu: ['', Validators.pattern(/^[\d\s,;]*$/)],
    color: [EMPRESA_COLORES[0] as string],
  });

  ngOnInit(): void {
    const e = this.empresa();
    if (e) {
      this.form.patchValue(e);
      this.seleccionados.set(new Set(e.subrubros));
    } else {
      this.form.controls.color.setValue(this.colorSugerido());
    }
  }

  protected alternarSubrubro(id: string): void {
    this.seleccionados.update((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  protected async generarKeywords(): Promise<void> {
    const { descripcion, rubro } = this.form.getRawValue();
    this.errorIa.set('');
    if (!descripcion.trim()) {
      this.errorIa.set('Escribe una descripción primero.');
      return;
    }
    this.generando.set(true);
    try {
      const kw = await this.iaApi.sugerirKeywords(descripcion, rubro);
      if (kw.length) this.form.controls.keywords.setValue(kw.join(', '));
    } catch (e) {
      this.errorIa.set(
        e instanceof HttpErrorResponse && e.status === 0
          ? 'El servidor local no responde: la sugerencia con IA corre ahí.'
          : mensajeDeError(e),
      );
    } finally {
      this.generando.set(false);
    }
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardar.emit({ ...this.form.getRawValue(), subrubros: [...this.seleccionados()] });
  }
}
