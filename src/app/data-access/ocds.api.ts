import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config';
import { AdjudicacionOcds } from '../domain/adjudicacion-ocds';

interface OcdsParty {
  readonly name?: string;
  readonly roles?: readonly string[];
  readonly identifier?: { readonly id?: string };
}
interface OcdsAward {
  readonly title?: string;
  readonly date?: string;
  readonly value?: { readonly amount?: number };
  readonly items?: readonly {
    readonly description?: string;
    readonly quantity?: number;
    readonly unit?: { readonly name?: string; readonly value?: { readonly amount?: number } };
  }[];
}
interface OcdsRespuesta {
  readonly releases?: readonly {
    readonly parties?: readonly OcdsParty[];
    readonly awards?: readonly OcdsAward[];
    readonly tender?: { readonly title?: string };
  }[];
}

const limpiar = (n?: string): string => n?.split('|')[0]?.trim() ?? '';

/** 🟢 Adjudicaciones en formato OCDS (API pública de ChileCompra, sin ticket). */
@Injectable({ providedIn: 'root' })
export class OcdsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  async adjudicacion(codigo: string): Promise<AdjudicacionOcds | null> {
    try {
      const data = await firstValueFrom(
        this.http.get<OcdsRespuesta>(`${this.config.ocdsUrl}/${encodeURIComponent(codigo)}`),
      );
      return this.parse(data, codigo);
    } catch {
      return null;
    }
  }

  private parse(data: OcdsRespuesta, codigo: string): AdjudicacionOcds | null {
    const release = data.releases?.[0];
    const award = release?.awards?.[0];
    if (!release || !award) return null;
    const parties = release.parties ?? [];
    const comprador = parties.find(
      (p) => p.roles?.includes('buyer') || p.roles?.includes('procuringEntity'),
    );
    const proveedor = parties.find((p) => p.roles?.includes('supplier'));
    const oferentes = parties.filter(
      (p) => p.roles?.includes('tenderer') && !p.roles.includes('supplier'),
    );
    return {
      codigo,
      titulo: award.title || release.tender?.title || '',
      organismo: limpiar(comprador?.name),
      ganador: limpiar(proveedor?.name),
      rutGanador: proveedor?.identifier?.id ?? '',
      monto: award.value?.amount ?? 0,
      fecha: award.date?.substring(0, 10) ?? '',
      oferentes: oferentes.length + (proveedor ? 1 : 0),
      items: (award.items ?? []).map((it) => ({
        descripcion: it.description ?? '',
        cantidad: it.quantity ?? 0,
        precioUnitario: it.unit?.value?.amount ?? 0,
        unidad: it.unit?.name ?? '',
      })),
    };
  }
}
