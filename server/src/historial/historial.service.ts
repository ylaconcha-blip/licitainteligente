import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DuckDbService } from '../database/duckdb.service.js';
import { BuscarProductoDto } from './dto/buscar-producto.dto.js';
import { FilaLinea, FilaResumenProveedor, HistorialRepository } from './historial.repository.js';
import {
  EstadoBase,
  FichaProveedor,
  LineaCompra,
  OrganismoEncontrado,
  ResultadoProducto,
  ResumenProveedor,
} from './historial.types.js';

const MESES_POR_DEFECTO = 12;
const MUESTRA_MINIMA_ORDENES = 3;

/** Casos de uso del historial de órdenes de compra (🟢 datos reales de Datos Abiertos). */
@Injectable()
export class HistorialService {
  constructor(
    private readonly repo: HistorialRepository,
    private readonly db: DuckDbService,
  ) {}

  async estado(): Promise<EstadoBase> {
    const meses = this.db.mesesCargados();
    if (!meses.length) return { meses, lineas: 0, ordenes: 0, proveedores: 0 };
    return { meses, ...(await this.repo.totales()) };
  }

  async buscarProducto(dto: BuscarProductoDto): Promise<ResultadoProducto> {
    const meses = this.mesesConsultados(dto.meses ?? MESES_POR_DEFECTO);
    const filtro = this.repo.filtroProducto(dto, meses[0]!);
    try {
      const [est, regiones, proveedores, lineas] = await Promise.all([
        this.repo.estadistica(filtro),
        this.repo.porRegion(filtro),
        this.repo.proveedoresDe(filtro),
        this.repo.lineasDe(filtro),
      ]);
      const ordenes = est['ordenes'] ?? 0;
      return {
        meses,
        estadistica: {
          lineas: est['lineas'] ?? 0,
          ordenes,
          mediana: est['mediana'] ?? null,
          p25: est['p25'] ?? null,
          p75: est['p75'] ?? null,
          minimo: est['minimo'] ?? null,
          maximo: est['maximo'] ?? null,
        },
        muestra: ordenes >= MUESTRA_MINIMA_ORDENES ? 'suficiente' : 'referencial',
        porRegion: regiones.map((r) => ({
          region: r.region ?? 'Sin región',
          lineas: r.lineas,
          mediana: r.mediana,
        })),
        proveedores: proveedores.map((p) => this.aResumen(p)),
        lineas: lineas.map((l) => this.aLinea(l)),
      };
    } catch (e) {
      throw this.traducirError(e);
    }
  }

  async fichaProveedor(rut: string): Promise<FichaProveedor> {
    this.exigirDatos();
    const [resumen, porMes, organismos, ultimas] = await Promise.all([
      this.repo.resumenProveedor(rut),
      this.repo.porMesProveedor(rut),
      this.repo.organismosProveedor(rut),
      this.repo.ultimasLineasProveedor(rut),
    ]);
    return {
      proveedor: resumen ? this.aResumen(resumen) : null,
      porMes: porMes.map((m) => ({ mes: m.mes, ordenes: m.ordenes, montoNeto: m.monto_neto ?? 0 })),
      organismos: organismos.map((o) => ({
        organismo: o.organismo ?? 'Sin nombre',
        ordenes: o.ordenes,
        montoNeto: o.monto_neto ?? 0,
      })),
      ultimasLineas: ultimas.map((l) => this.aLinea(l)),
    };
  }

  async buscarOrganismos(texto: string): Promise<OrganismoEncontrado[]> {
    this.exigirDatos();
    return this.repo.buscarOrganismos(texto.trim());
  }

  /** Los últimos N meses cargados, en orden. */
  private mesesConsultados(n: number): string[] {
    this.exigirDatos();
    return this.db.mesesCargados().slice(-n);
  }

  private exigirDatos(): void {
    if (!this.db.tieneDatos()) {
      throw new ServiceUnavailableException(
        'La base está vacía: deja los zips mensuales en la carpeta de datos y cárgalos.',
      );
    }
  }

  private traducirError(e: unknown): Error {
    const mensaje = e instanceof Error ? e.message : String(e);
    if (/regex|regular expression|missing \)|invalid/i.test(mensaje)) {
      return new BadRequestException(`Patrón de búsqueda inválido: ${mensaje.split('\n')[0]}`);
    }
    return e instanceof Error ? e : new Error(mensaje);
  }

  private aResumen(p: FilaResumenProveedor): ResumenProveedor {
    return {
      rut: p.rut,
      nombre: p.nombre ?? p.rut,
      comuna: p.comuna,
      region: p.region,
      calificacion: p.calificacion,
      evaluaciones: p.evaluaciones,
      ordenes: p.ordenes,
      lineas: p.lineas,
      montoNeto: p.monto_neto ?? 0,
      precioMediano: p.precio_mediano,
      organismos: p.organismos,
      porcentajeCompraAgil: Math.round(p.pct_agil ?? 0),
    };
  }

  private aLinea(l: FilaLinea): LineaCompra {
    return {
      mes: l.mes,
      codigoOc: l.codigo_oc,
      fecha: l.fecha_envio,
      organismo: l.organismo,
      region: l.region_unidad,
      rutProveedor: l.rut_proveedor,
      proveedor: l.proveedor,
      especificacion: l.especificacion ?? '',
      cantidad: l.cantidad,
      unidad: l.unidad_medida,
      precioNeto: l.precio_neto,
      totalNeto: l.total_linea_neto,
      compraAgil: /^s/i.test(l.es_compra_agil ?? ''),
      procedencia: l.procedencia,
    };
  }
}
