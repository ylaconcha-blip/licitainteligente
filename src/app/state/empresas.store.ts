import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageKeys } from '../core/storage/storage-keys';
import { StorageService } from '../core/storage/storage.service';
import { EMPRESAS_INICIALES, Empresa, completarEmpresa } from '../domain/empresa';

/** Empresas del usuario y cuál está activa. */
@Injectable({ providedIn: 'root' })
export class EmpresasStore {
  private readonly storage = inject(StorageService);

  private readonly _empresas = signal<readonly Empresa[]>(
    this.storage.read<Empresa[] | null>(StorageKeys.empresas, null)?.map(completarEmpresa) ??
      EMPRESAS_INICIALES,
  );
  private readonly _activaId = signal(this.storage.readText(StorageKeys.empresaActiva));

  readonly empresas = this._empresas.asReadonly();
  readonly activa = computed<Empresa>(() => {
    const lista = this._empresas();
    return lista.find((e) => e.id === this._activaId()) ?? lista[0] ?? EMPRESAS_INICIALES[0]!;
  });

  activar(id: string): void {
    this._activaId.set(id);
    this.storage.writeText(StorageKeys.empresaActiva, id);
  }

  /** Crea o actualiza. Devuelve la empresa guardada. */
  guardar(datos: Omit<Empresa, 'id'>, id?: string): Empresa {
    const empresa: Empresa = { ...datos, id: id ?? `emp_${Date.now()}` };
    this._empresas.update((lista) =>
      id ? lista.map((e) => (e.id === id ? empresa : e)) : [...lista, empresa],
    );
    this.persistir();
    if (!id) this.activar(empresa.id);
    return empresa;
  }

  eliminar(id: string): void {
    if (this._empresas().length <= 1) return;
    this._empresas.update((lista) => lista.filter((e) => e.id !== id));
    this.persistir();
    if (this._activaId() === id) this.activar(this._empresas()[0]!.id);
  }

  private persistir(): void {
    this.storage.write(StorageKeys.empresas, this._empresas());
  }
}
