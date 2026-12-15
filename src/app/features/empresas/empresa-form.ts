import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { APP_CONFIG } from '../../core/config/app-config';
import { mensajeDeError } from '../../core/http/errors';
import { IaApi } from '../../data-access/ia.api';
import { EMPRESA_COLORES, Empresa, RUBROS } from '../../domain/empresa';
import { Concepto, PRIORIDADES, Prioridad } from '../../domain/mapa-busqueda';
import { Termino } from '../../domain/texto';
import { TESAURO, conceptoDelTesauro } from '../../domain/tesauro';

export type DatosEmpresa = Omit<Empresa, 'id'>;

type GrupoConcepto = FormGroup<{
  nombre: FormControl<string>;
  prioridad: FormControl<Prioridad>;
  terminos: FormControl<string>;
  codigos: FormControl<string>;
}>;

/** Un concepto necesita términos, códigos ONU o ambos. */
function terminosOCodigos(grupo: AbstractControl): ValidationErrors | null {
  const { terminos, codigos } = (grupo as GrupoConcepto).getRawValue();
  return terminos.trim() || codigos.trim() ? null : { vacio: true };
}

/** Formulario de alta/edición de empresa, con su mapa de búsqueda por conceptos. */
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
  /** Índice del concepto cuyos términos se están sugiriendo con IA. */
  protected readonly sugiriendo = signal<number | null>(null);
  protected readonly errorIa = signal('');

  readonly empresa = input<Empresa | null>(null);
  readonly colorSugerido = input<string>(EMPRESA_COLORES[0]);
  readonly guardar = output<DatosEmpresa>();
  readonly cancelar = output();

  protected readonly colores = EMPRESA_COLORES;
  protected readonly rubros = RUBROS;
  protected readonly prioridades = PRIORIDADES;
  protected readonly tesauro = TESAURO;

  protected readonly conceptos = new FormArray<GrupoConcepto>([]);

  protected readonly form = this.fb.group({
    nombre: ['', Validators.required],
    rut: [''],
    descripcion: [''],
    experienciaAnios: [5, [Validators.min(0)]],
    montoMaximo: [50_000_000, [Validators.min(0)]],
    rubro: ['comunicaciones'],
    conceptos: this.conceptos,
    exclusiones: [''],
    color: [EMPRESA_COLORES[0] as string],
  });

  ngOnInit(): void {
    const e = this.empresa();
    if (e) {
      const { conceptos, ...resto } = e;
      this.form.patchValue(resto);
      conceptos.forEach((c) => this.conceptos.push(this.grupoConcepto(c)));
    } else {
      this.form.controls.color.setValue(this.colorSugerido());
    }
  }

  protected agregarVacio(): void {
    this.conceptos.push(
      this.grupoConcepto({ nombre: '', prioridad: 'media', terminos: '', codigos: '' }),
    );
  }

  /** Conceptos del mapa que también existen en el tesauro (se pueden actualizar). */
  protected cuantosDelTesauro(): number {
    return this.conceptos.getRawValue().filter((c) => conceptoDelTesauro(c.nombre)).length;
  }

  /**
   * Trae los términos y códigos vigentes del tesauro a los conceptos del mismo nombre. Agrega
   * lo nuevo sin borrar lo que el usuario sumó a mano y respeta la prioridad elegida.
   */
  protected actualizarDelTesauro(): void {
    for (const grupo of this.conceptos.controls) {
      const actual = grupo.getRawValue();
      const base = conceptoDelTesauro(actual.nombre);
      if (!base) continue;
      grupo.patchValue({
        terminos: unir(base.terminos, actual.terminos),
        codigos: unir(base.codigos, actual.codigos),
      });
    }
  }

  /** value: "grupo::nombre" para un concepto, "grupo::*" para todo el grupo. */
  protected agregarDelTesauro(evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    const [grupo, nombre] = select.value.split('::');
    select.value = '';
    const g = TESAURO.find((x) => x.nombre === grupo);
    if (!g) return;
    for (const c of g.conceptos) {
      if ((nombre === '*' || c.nombre === nombre) && !this.tieneConcepto(c.nombre)) {
        this.conceptos.push(this.grupoConcepto(c));
      }
    }
  }

  protected quitar(i: number): void {
    this.conceptos.removeAt(i);
  }

  protected tieneConcepto(nombre: string): boolean {
    return this.conceptos.getRawValue().some((c) => c.nombre === nombre);
  }

  /** Pide a la IA más términos para un concepto y agrega los que no estén. */
  protected async sugerirTerminos(i: number): Promise<void> {
    const grupo = this.conceptos.at(i);
    const { nombre, terminos } = grupo.getRawValue();
    const { descripcion, rubro } = this.form.getRawValue();
    this.errorIa.set('');
    if (!nombre.trim()) {
      this.errorIa.set('Ponle nombre al concepto primero.');
      return;
    }
    this.sugiriendo.set(i);
    try {
      const sugeridos = await this.iaApi.sugerirKeywords(
        `${descripcion}\nConcepto a ampliar: ${nombre}. Términos que ya tiene: ${terminos}`,
        rubro,
      );
      const actuales = Termino.lista(terminos);
      const nuevos = Termino.lista(sugeridos.join(','))
        .filter((t) => !actuales.some((a) => a.original.toLowerCase() === t.original.toLowerCase()))
        .map((t) => t.original);
      if (nuevos.length) {
        grupo.patchValue({ terminos: [terminos.trim(), ...nuevos].filter(Boolean).join(', ') });
      }
    } catch (e) {
      this.errorIa.set(
        e instanceof HttpErrorResponse && e.status === 0
          ? 'El servidor local no responde: la sugerencia con IA corre ahí.'
          : mensajeDeError(e),
      );
    } finally {
      this.sugiriendo.set(null);
    }
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardar.emit(this.form.getRawValue());
  }

  private grupoConcepto(c: Concepto): GrupoConcepto {
    return this.fb.group(
      {
        nombre: [c.nombre, Validators.required],
        prioridad: this.fb.control<Prioridad>(c.prioridad),
        terminos: [c.terminos],
        codigos: [c.codigos, Validators.pattern(/^[\d\s,;]*$/)],
      },
      { validators: terminosOCodigos },
    );
  }
}

/** Une dos listas separadas por coma, sin repetir (sin importar mayúsculas), en orden. */
function unir(primera: string, segunda: string): string {
  const vistos = new Set<string>();
  return [primera, segunda]
    .flatMap((lista) => lista.split(/[,;\n]+/))
    .map((x) => x.trim())
    .filter((x) => x && !vistos.has(x.toLowerCase()) && vistos.add(x.toLowerCase()))
    .join(', ');
}
