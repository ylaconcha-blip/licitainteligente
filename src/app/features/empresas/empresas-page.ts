import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { EMPRESA_COLORES, Empresa } from '../../domain/empresa';
import { SubrubroCatalogo } from '../../domain/subrubros';
import { MillonesPipe } from '../../shared/pipes/millones.pipe';
import { EmpresasStore } from '../../state/empresas.store';
import { DatosEmpresa, EmpresaForm } from './empresa-form';

type Edicion = { modo: 'nueva' } | { modo: 'editar'; empresa: Empresa } | null;

@Component({
  selector: 'app-empresas-page',
  imports: [EmpresaForm, MillonesPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresas-page.html',
})
export class EmpresasPage {
  protected readonly store = inject(EmpresasStore);
  private readonly router = inject(Router);
  protected readonly edicion = signal<Edicion>(null);

  protected colorSugerido(): string {
    return EMPRESA_COLORES[this.store.empresas().length % EMPRESA_COLORES.length]!;
  }

  protected subrubro(id: string): { label: string; tono: string } {
    const s = SubrubroCatalogo.porId(id);
    return s ? { label: s.label, tono: s.tono } : { label: id, tono: 'blue' };
  }

  protected guardar(datos: DatosEmpresa): void {
    const e = this.edicion();
    this.store.guardar(datos, e?.modo === 'editar' ? e.empresa.id : undefined);
    this.edicion.set(null);
  }

  protected activar(id: string): void {
    this.store.activar(id);
    void this.router.navigate(['/top']);
  }

  protected eliminar(e: Empresa): void {
    if (confirm(`¿Eliminar ${e.nombre}?`)) this.store.eliminar(e.id);
  }
}
