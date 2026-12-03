import { Injectable, inject } from '@angular/core';
import { AdjudicacionCompraAgil, Cotizacion } from '../../domain/compra-agil';
import { Empresa } from '../../domain/empresa';
import { LegacyKey, LegacyKeys, StorageKey, StorageKeys } from './storage-keys';
import { StorageService } from './storage.service';

/* Formas guardadas por la v10. */
interface EmpresaV10 {
  id: string;
  nombre: string;
  rut?: string;
  desc?: string;
  exp?: number;
  montoMax?: number;
  rubro?: string;
  subrubros?: string[];
  keywords?: string;
  color?: string;
}
interface CaV10 {
  codigo: string;
  nombre?: string;
  qs?: string[];
  organismo?: string;
  region?: string;
  monto?: number;
  nOferentes?: number;
  ganador?: string;
  rutGanador?: string;
  esEMT?: boolean;
  montoGanador?: number;
  fecha?: string;
  productos?: { nombre?: string; cantidad?: number; unidad?: string }[];
  cotizaciones?: { razon?: string; rut?: string; monto?: number; ganador?: boolean }[];
}

/**
 * Copia una sola vez los datos de la v10 (mismo navegador y dominio) al formato nuevo.
 * Nunca modifica ni borra las claves antiguas.
 */
@Injectable({ providedIn: 'root' })
export class LegacyImporter {
  private readonly storage = inject(StorageService);

  importarSiCorresponde(): void {
    if (this.storage.read<boolean>(StorageKeys.importacionLegada, false)) return;

    this.copiarTexto(LegacyKeys.ticketMp, StorageKeys.ticketMp);
    this.copiarTexto(LegacyKeys.anthropicKey, StorageKeys.anthropicKey);
    this.copiarTexto(LegacyKeys.proxyCompraAgil, StorageKeys.proxyCompraAgil);
    this.copiarTexto(LegacyKeys.empresaActiva, StorageKeys.empresaActiva);

    const empresas = this.storage.read<EmpresaV10[] | null>(LegacyKeys.empresas, null);
    if (empresas?.length) {
      this.storage.write(
        StorageKeys.empresas,
        empresas.map((e) => this.empresa(e)),
      );
    }
    const ca = this.storage.read<CaV10[]>(LegacyKeys.historialCompraAgil, []);
    if (ca.length) {
      this.storage.write(
        StorageKeys.historialCompraAgil,
        ca.map((a) => this.compraAgil(a)),
      );
    }

    this.storage.write(StorageKeys.importacionLegada, true);
  }

  private copiarTexto(origen: LegacyKey, destino: StorageKey): void {
    const valor = this.storage.readText(origen);
    if (valor && !this.storage.readText(destino)) this.storage.writeText(destino, valor);
  }

  private empresa(e: EmpresaV10): Empresa {
    return {
      id: e.id,
      nombre: e.nombre.replace(/^OUTRO SpA$/, 'OUTRO S.A.C.'),
      rut: e.rut ?? '',
      descripcion: e.desc ?? '',
      experienciaAnios: e.exp ?? 5,
      montoMaximo: e.montoMax ?? 50_000_000,
      rubro: e.rubro ?? 'otro',
      subrubros: e.subrubros ?? [],
      keywords: e.keywords ?? '',
      exclusiones: '',
      codigosOnu: '',
      color: e.color ?? '#185FA5',
    };
  }

  private compraAgil(a: CaV10): AdjudicacionCompraAgil {
    const cotizaciones: Cotizacion[] = (a.cotizaciones ?? []).map((c) => ({
      razonSocial: c.razon ?? '',
      rut: c.rut ?? '',
      esEmt: false,
      monto: c.monto ?? 0,
      ganadora: !!c.ganador,
    }));
    return {
      codigo: a.codigo,
      nombre: a.nombre ?? '',
      keywords: a.qs ?? [],
      organismo: a.organismo ?? '',
      region: a.region ?? '',
      montoDisponible: a.monto ?? 0,
      oferentes: a.nOferentes ?? 0,
      ganador: a.ganador ?? '',
      rutGanador: a.rutGanador ?? '',
      ganadorEsEmt: !!a.esEMT,
      montoGanador: a.montoGanador ?? 0,
      fecha: a.fecha ?? '',
      productos: (a.productos ?? []).map((p) => ({
        nombre: p.nombre ?? '',
        cantidad: p.cantidad ?? null,
        unidad: p.unidad ?? '',
      })),
      cotizaciones,
    };
  }
}
