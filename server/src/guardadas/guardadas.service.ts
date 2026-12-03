import { Injectable } from '@nestjs/common';
import { fusionarGuardadas, type Guardada } from './guardada.js';
import { GuardadasRepository } from './guardadas.repository.js';

@Injectable()
export class GuardadasService {
  /** Serializa las escrituras: dos sincronizaciones a la vez no se pisan. */
  private cola: Promise<unknown> = Promise.resolve();

  constructor(private readonly repositorio: GuardadasRepository) {}

  listar(): Promise<Guardada[]> {
    return this.repositorio.leer();
  }

  /** Une lo que trae el navegador con lo guardado y devuelve la lista completa resultante. */
  sincronizar(items: readonly Guardada[]): Promise<Guardada[]> {
    const tarea = this.cola.then(async () => {
      const lista = fusionarGuardadas(await this.repositorio.leer(), items);
      await this.repositorio.escribir(lista);
      return lista;
    });
    this.cola = tarea.catch(() => undefined);
    return tarea;
  }
}
