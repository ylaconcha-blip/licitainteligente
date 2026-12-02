import { Injectable } from '@nestjs/common';
import type { DuckDBValue } from '@duckdb/node-api';
import { DuckDbService } from '../database/duckdb.service.js';
import { BuscarProductoDto } from './dto/buscar-producto.dto.js';

/** Filtro SQL parametrizado: el texto lo arma el código, los valores siempre van como parámetros. */
interface Filtro {
  readonly where: string;
  readonly params: Record<string, DuckDBValue>;
}

export interface FilaResumenProveedor extends Record<string, unknown> {
  rut: string;
  nombre: string | null;
  comuna: string | null;
  region: string | null;
  calificacion: number | null;
  evaluaciones: number | null;
  ordenes: number;
  lineas: number;
  monto_neto: number | null;
  precio_mediano: number | null;
  organismos: number;
  pct_agil: number | null;
}

export interface FilaLinea extends Record<string, unknown> {
  mes: string;
  codigo_oc: string;
  fecha_envio: string | null;
  organismo: string | null;
  region_unidad: string | null;
  rut_proveedor: string | null;
  proveedor: string | null;
  especificacion: string | null;
  cantidad: number | null;
  unidad_medida: string | null;
  precio_neto: number | null;
  total_linea_neto: number | null;
  es_compra_agil: string | null;
  procedencia: string | null;
}

const TEXTO = `strip_accents(upper(coalesce(l.especificacion_comprador, '') || ' | ' || coalesce(l.especificacion_proveedor, '') || ' | ' || coalesce(l.producto_generico, '')))`;

const COLUMNAS_LINEA = `
  l.mes, l.codigo_oc, l.fecha_envio, g.organismo, l.region_unidad, l.rut_proveedor,
  p.nombre_proveedor AS proveedor,
  coalesce(l.especificacion_comprador, l.especificacion_proveedor, l.producto_generico) AS especificacion,
  l.cantidad, l.unidad_medida, l.precio_neto, l.total_linea_neto, l.es_compra_agil, l.procedencia`;

const JOINS = `
  LEFT JOIN organismos g ON g.codigo_organismo = l.codigo_organismo
  LEFT JOIN proveedores p ON p.rut_proveedor = l.rut_proveedor`;

/** Consultas sobre las líneas de órdenes de compra. */
@Injectable()
export class HistorialRepository {
  constructor(private readonly db: DuckDbService) {}

  async totales(): Promise<{ lineas: number; ordenes: number; proveedores: number }> {
    const [fila] = await this.db.consultar<{
      lineas: number;
      ordenes: number;
      proveedores: number;
    }>(
      `SELECT count(*)::INTEGER AS lineas, count(DISTINCT codigo_oc)::INTEGER AS ordenes,
              count(DISTINCT rut_proveedor)::INTEGER AS proveedores FROM lineas`,
    );
    return fila ?? { lineas: 0, ordenes: 0, proveedores: 0 };
  }

  // ── Producto ──

  filtroProducto(dto: BuscarProductoDto, desdeMes: string): Filtro {
    const condiciones = [
      `l.mes >= $desde`,
      `regexp_matches(${TEXTO}, strip_accents($incluye), 'i')`,
    ];
    const params: Record<string, DuckDBValue> = { desde: desdeMes, incluye: dto.incluye };
    if (dto.requiere) {
      condiciones.push(`regexp_matches(${TEXTO}, strip_accents($requiere), 'i')`);
      params['requiere'] = dto.requiere;
    }
    if (dto.excluye) {
      condiciones.push(`NOT regexp_matches(${TEXTO}, strip_accents($excluye), 'i')`);
      params['excluye'] = dto.excluye;
    }
    if (dto.region) {
      condiciones.push(`strip_accents(l.region_unidad) ILIKE '%' || strip_accents($region) || '%'`);
      params['region'] = dto.region;
    }
    if (dto.organismo) {
      condiciones.push(
        `(l.codigo_organismo = $organismo OR l.codigo_organismo IN
          (SELECT codigo_organismo FROM organismos
            WHERE strip_accents(organismo) ILIKE '%' || strip_accents($organismo) || '%'))`,
      );
      params['organismo'] = dto.organismo;
    }
    if (dto.precioMin !== undefined) {
      condiciones.push(`l.precio_neto >= $precioMin`);
      params['precioMin'] = dto.precioMin;
    }
    if (dto.precioMax !== undefined) {
      condiciones.push(`l.precio_neto <= $precioMax`);
      params['precioMax'] = dto.precioMax;
    }
    return { where: condiciones.join(' AND '), params };
  }

  async estadistica(f: Filtro): Promise<Record<string, number | null>> {
    const [fila] = await this.db.consultar<Record<string, number | null>>(
      `SELECT count(*)::INTEGER AS lineas, count(DISTINCT l.codigo_oc)::INTEGER AS ordenes,
              median(l.precio_neto) AS mediana, quantile_cont(l.precio_neto, 0.25) AS p25,
              quantile_cont(l.precio_neto, 0.75) AS p75, min(l.precio_neto) AS minimo, max(l.precio_neto) AS maximo
       FROM lineas l WHERE ${f.where}`,
      f.params,
    );
    return fila ?? {};
  }

  porRegion(
    f: Filtro,
  ): Promise<{ region: string | null; lineas: number; mediana: number | null }[]> {
    return this.db.consultar(
      `SELECT l.region_unidad AS region, count(*)::INTEGER AS lineas, median(l.precio_neto) AS mediana
       FROM lineas l WHERE ${f.where} GROUP BY 1 ORDER BY lineas DESC`,
      f.params,
    );
  }

  proveedoresDe(f: Filtro, limite = 30): Promise<FilaResumenProveedor[]> {
    return this.db.consultar<FilaResumenProveedor>(
      `SELECT l.rut_proveedor AS rut, any_value(p.nombre_proveedor) AS nombre, any_value(p.comuna_proveedor) AS comuna,
              any_value(p.region_proveedor) AS region, any_value(p.calificacion) AS calificacion,
              any_value(p.cantidad_evaluaciones) AS evaluaciones,
              count(DISTINCT l.codigo_oc)::INTEGER AS ordenes, count(*)::INTEGER AS lineas,
              sum(l.total_linea_neto) AS monto_neto, median(l.precio_neto) AS precio_mediano,
              count(DISTINCT l.codigo_organismo)::INTEGER AS organismos,
              100.0 * count(DISTINCT CASE WHEN l.es_compra_agil ILIKE 's%' THEN l.codigo_oc END) / count(DISTINCT l.codigo_oc) AS pct_agil
       FROM lineas l LEFT JOIN proveedores p ON p.rut_proveedor = l.rut_proveedor
       WHERE ${f.where} AND l.rut_proveedor IS NOT NULL
       GROUP BY l.rut_proveedor ORDER BY ordenes DESC, monto_neto DESC LIMIT ${Math.trunc(limite)}`,
      f.params,
    );
  }

  lineasDe(f: Filtro, limite = 200): Promise<FilaLinea[]> {
    return this.db.consultar<FilaLinea>(
      `SELECT ${COLUMNAS_LINEA} FROM lineas l ${JOINS}
       WHERE ${f.where} ORDER BY l.fecha_envio DESC NULLS LAST LIMIT ${Math.trunc(limite)}`,
      f.params,
    );
  }

  // ── Proveedor ──

  async resumenProveedor(rut: string): Promise<FilaResumenProveedor | null> {
    const filas = await this.proveedoresDe({ where: 'l.rut_proveedor = $rut', params: { rut } }, 1);
    if (filas[0]) return filas[0];
    const [ficha] = await this.db.consultar<FilaResumenProveedor>(
      `SELECT rut_proveedor AS rut, nombre_proveedor AS nombre, comuna_proveedor AS comuna, region_proveedor AS region,
              calificacion, cantidad_evaluaciones AS evaluaciones, 0 AS ordenes, 0 AS lineas, 0 AS monto_neto,
              NULL AS precio_mediano, 0 AS organismos, 0 AS pct_agil
       FROM proveedores WHERE rut_proveedor = $rut`,
      { rut },
    );
    return ficha ?? null;
  }

  porMesProveedor(
    rut: string,
  ): Promise<{ mes: string; ordenes: number; monto_neto: number | null }[]> {
    return this.db.consultar(
      `SELECT mes, count(DISTINCT codigo_oc)::INTEGER AS ordenes, sum(total_linea_neto) AS monto_neto
       FROM lineas WHERE rut_proveedor = $rut GROUP BY mes ORDER BY mes`,
      { rut },
    );
  }

  organismosProveedor(
    rut: string,
  ): Promise<{ organismo: string | null; ordenes: number; monto_neto: number | null }[]> {
    return this.db.consultar(
      `SELECT g.organismo, count(DISTINCT l.codigo_oc)::INTEGER AS ordenes, sum(l.total_linea_neto) AS monto_neto
       FROM lineas l LEFT JOIN organismos g ON g.codigo_organismo = l.codigo_organismo
       WHERE l.rut_proveedor = $rut GROUP BY 1 ORDER BY monto_neto DESC NULLS LAST LIMIT 20`,
      { rut },
    );
  }

  ultimasLineasProveedor(rut: string): Promise<FilaLinea[]> {
    return this.db.consultar<FilaLinea>(
      `SELECT ${COLUMNAS_LINEA} FROM lineas l ${JOINS}
       WHERE l.rut_proveedor = $rut ORDER BY l.fecha_envio DESC NULLS LAST LIMIT 100`,
      { rut },
    );
  }

  // ── Organismos ──

  buscarOrganismos(
    texto: string,
  ): Promise<{ codigo: string; nombre: string; sector: string | null }[]> {
    return this.db.consultar(
      `SELECT codigo_organismo AS codigo, organismo AS nombre, sector FROM organismos
       WHERE strip_accents(organismo) ILIKE '%' || strip_accents($q) || '%' OR codigo_organismo = $q ORDER BY organismo LIMIT 30`,
      { q: texto },
    );
  }
}
