import { Injectable } from '@angular/core';
import { ItemLicitacion, Licitacion } from './licitacion';
import { MpItemRaw, MpLicitacionRaw } from './mp-raw';

const MODALIDAD_PAGO: Readonly<Record<string, string>> = {
  '1': '30 días',
  '2': '30-60-90 días',
  '3': 'Al día',
  '4': 'Anual',
  '6': 'Contra entrega',
  '7': 'Mensual',
  '10': '60 días',
};

function num(v: number | string | null | undefined): number {
  const n = typeof v === 'number' ? v : parseFloat(v ?? '');
  return Number.isFinite(n) ? n : 0;
}

function numONulo(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

/** Convierte las respuestas crudas de Mercado Público en el modelo `Licitacion`. */
@Injectable({ providedIn: 'root' })
export class MapeadorLicitacion {
  desdeListado(raw: MpLicitacionRaw, diasPublicada: number | null): Licitacion {
    return {
      codigo: raw.CodigoExterno ?? '',
      nombre: raw.Nombre ?? '',
      organismo:
        raw.NombreOrganismo || raw.Comprador?.NombreOrganismo || raw.Comprador?.Nombre || '',
      region: raw.RegionUnidad || raw.Comprador?.RegionUnidad || '',
      comuna: raw.Comprador?.ComunaUnidad ?? '',
      estado: raw.CodigoEstado === undefined ? '' : String(raw.CodigoEstado),
      tipo: raw.Tipo ?? '',
      montoEstimado: num(raw.MontoEstimado),
      moneda: raw.Moneda || 'CLP',
      fechaCierre: raw.FechaCierre || raw.Fechas?.FechaCierre || '',
      diasCierre: num(raw.DiasCierreLicitacion),
      reclamos: num(raw.CantidadReclamos),
      convocatoria: numONulo(raw.TipoConvocatoria),
      tomaRazon: numONulo(raw.TomaRazon),
      extensionPlazo: numONulo(raw.ExtensionPlazo),
      oferentes: num(raw.Adjudicacion?.NumeroOferentes),
      actaUrl: raw.Adjudicacion?.UrlActa ?? '',
      descripcion: raw.Descripcion ?? '',
      diasPublicada,
      detalle: null,
    };
  }

  /** Devuelve una copia de la licitación completada con el detalle por código. */
  conDetalle(base: Licitacion, d: MpLicitacionRaw): Licitacion {
    const duracion = d.TiempoDuracionContrato
      ? `${d.TiempoDuracionContrato} ${d.TipoDuracionContrato ?? ''}`.trim()
      : '';
    return {
      ...base,
      organismo: d.Comprador?.NombreOrganismo || base.organismo,
      region: d.Comprador?.RegionUnidad || base.region,
      comuna: d.Comprador?.ComunaUnidad || base.comuna,
      montoEstimado: num(d.MontoEstimado) || base.montoEstimado,
      moneda: d.Moneda || base.moneda,
      diasCierre: num(d.DiasCierreLicitacion) || base.diasCierre,
      reclamos: num(d.CantidadReclamos),
      convocatoria: numONulo(d.TipoConvocatoria) ?? base.convocatoria,
      tomaRazon: numONulo(d.TomaRazon) ?? base.tomaRazon,
      extensionPlazo: numONulo(d.ExtensionPlazo) ?? base.extensionPlazo,
      oferentes: num(d.Adjudicacion?.NumeroOferentes) || base.oferentes,
      actaUrl: d.Adjudicacion?.UrlActa || base.actaUrl,
      descripcion: d.Descripcion || base.descripcion,
      fechaCierre: d.Fechas?.FechaCierre || base.fechaCierre,
      detalle: {
        direccion: d.Comprador?.DireccionUnidad ?? '',
        rutOrganismo: d.Comprador?.RutUnidad ?? '',
        modalidadPago: MODALIDAD_PAGO[String(d.Modalidad ?? '')] ?? '',
        duracion,
        renovable: numONulo(d.EsRenovable),
        subcontratacion: numONulo(d.SubContratacion),
        responsableContrato: d.NombreResponsableContrato ?? '',
        emailContrato: d.EmailResponsableContrato ?? '',
        fonoContrato: d.FonoResponsableContrato ?? '',
        fechaFinalPreguntas: d.Fechas?.FechaFinal ?? '',
        fechaAperturaTecnica: d.Fechas?.FechaActoAperturaTecnica ?? '',
        fechaAdjudicacionEstimada: d.Fechas?.FechaEstimadaAdjudicacion ?? '',
        items: (d.Items?.Listado ?? []).map((it) => this.item(it)),
      },
    };
  }

  private item(it: MpItemRaw): ItemLicitacion {
    return {
      correlativo: it.Correlativo ?? null,
      codigoProducto: it.CodigoProducto === undefined ? '' : String(it.CodigoProducto),
      categoria: it.Categoria ?? '',
      producto: it.NombreProducto || it.Descripcion || '',
      especificacion: it.NombreProducto && it.Descripcion ? it.Descripcion : '',
      cantidad: it.Cantidad ?? null,
      unidad: it.UnidadMedida ?? '',
      proveedorAdjudicado: it.Adjudicacion?.NombreProveedor ?? '',
      rutProveedor: it.Adjudicacion?.RutProveedor ?? '',
      montoUnitario: it.Adjudicacion?.MontoUnitario ?? null,
    };
  }
}
