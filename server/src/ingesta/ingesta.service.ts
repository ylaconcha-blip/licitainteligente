import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { DuckDbService, Tabla } from '../database/duckdb.service.js';
import {
  COLUMNAS_LINEA,
  COLUMNAS_ORDEN,
  COLUMNAS_ORGANISMO,
  COLUMNAS_PROVEEDOR,
  COLUMNAS_UNIDAD,
  MapaColumnas,
  NUMERICAS,
} from './columnas.js';
import { ZipExtractor } from './zip-extractor.js';

export interface ZipDisponible {
  readonly archivo: string;
  readonly mes: string;
  readonly cargado: boolean;
}

export interface ResultadoMes {
  readonly mes: string;
  readonly lineas: number;
  readonly ordenes: number;
  readonly columnasFaltantes: readonly string[];
}

export interface EstadoIngesta {
  readonly carpetaZips: string;
  readonly mesesCargados: readonly string[];
  readonly zips: readonly ZipDisponible[];
  readonly enCurso: { readonly mes: string; readonly paso: string } | null;
  readonly ultimoError: string | null;
  readonly ultimosResultados: readonly ResultadoMes[];
}

const lit = (s: string): string => `'${s.replaceAll("'", "''")}'`;
const ident = (s: string): string => `"${s.replaceAll('"', '""')}"`;

/** Convierte los zips mensuales de Datos Abiertos en Parquet (un archivo por tabla y mes). */
@Injectable()
export class IngestaService {
  private readonly logger = new Logger(IngestaService.name);
  private enCurso: { mes: string; paso: string } | null = null;
  private ultimoError: string | null = null;
  private ultimosResultados: ResultadoMes[] = [];

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly db: DuckDbService,
    private readonly zips: ZipExtractor,
  ) {}

  static mesDesdeNombre(nombre: string): string | null {
    const m = /(\d{4})[-_](\d{1,2})(?!\d)/.exec(nombre);
    if (!m) return null;
    const mes = Number(m[2]);
    return mes >= 1 && mes <= 12 ? `${m[1]}-${String(mes).padStart(2, '0')}` : null;
  }

  estado(): EstadoIngesta {
    const cargados = new Set(this.db.mesesCargados());
    return {
      carpetaZips: this.config.carpetaZips,
      mesesCargados: [...cargados],
      zips: this.zipsDisponibles().map((z) => ({ ...z, cargado: cargados.has(z.mes) })),
      enCurso: this.enCurso,
      ultimoError: this.ultimoError,
      ultimosResultados: this.ultimosResultados,
    };
  }

  /** Inicia en segundo plano la carga de los zips aún no cargados. */
  iniciarCargaPendientes(): { readonly pendientes: readonly string[] } {
    if (this.enCurso)
      throw new ConflictException(`Ya hay una carga en curso (${this.enCurso.mes}).`);
    const pendientes = this.estado().zips.filter((z) => !z.cargado);
    if (pendientes[0]) {
      this.enCurso = { mes: pendientes[0].mes, paso: 'En cola' };
      void this.cargar(pendientes.map((z) => z.archivo));
    }
    return { pendientes: pendientes.map((z) => z.mes) };
  }

  /** Carga los archivos indicados, uno tras otro. Pensado para la CLI. */
  async cargar(archivos: readonly string[]): Promise<ResultadoMes[]> {
    this.ultimoError = null;
    this.ultimosResultados = [];
    try {
      for (const archivo of archivos) this.ultimosResultados.push(await this.cargarMes(archivo));
      await this.db.refrescarVistas();
    } catch (e) {
      this.ultimoError = e instanceof Error ? e.message : String(e);
      this.logger.error(this.ultimoError);
    } finally {
      this.enCurso = null;
    }
    return this.ultimosResultados;
  }

  private zipsDisponibles(): Omit<ZipDisponible, 'cargado'>[] {
    if (!existsSync(this.config.carpetaZips)) return [];
    return readdirSync(this.config.carpetaZips)
      .filter((f) => f.toLowerCase().endsWith('.zip'))
      .map((archivo) => ({
        archivo: join(this.config.carpetaZips, archivo),
        mes: IngestaService.mesDesdeNombre(archivo),
      }))
      .filter((z): z is { archivo: string; mes: string } => z.mes !== null)
      .sort((a, b) => a.mes.localeCompare(b.mes));
  }

  private async cargarMes(rutaZip: string): Promise<ResultadoMes> {
    const mes = IngestaService.mesDesdeNombre(basename(rutaZip));
    if (!mes)
      throw new Error(
        `No se reconoce el mes en ${basename(rutaZip)} (se espera AAAA-MM en el nombre)`,
      );
    const tmp = join(this.config.carpetaParquet, '..', 'tmp');
    mkdirSync(tmp, { recursive: true });
    const csv = join(tmp, `${mes}.csv`);
    try {
      this.paso(mes, 'Descomprimiendo');
      await this.zips.extraerPrimerCsv(rutaZip, csv);
      this.logger.log(`${mes}: CSV de ${(statSync(csv).size / 1e6).toFixed(0)} MB`);

      this.paso(mes, 'Leyendo CSV');
      const lectura = `read_csv(${lit(csv)}, delim = ';', header = true, all_varchar = true,
        encoding = 'latin-1', ignore_errors = true, null_padding = true, strict_mode = false)`;
      const presentes = new Set(
        (
          await this.db.consultar<{ column_name: string }>(
            `SELECT column_name FROM (DESCRIBE SELECT * FROM ${lectura})`,
          )
        ).map((c) => c.column_name),
      );
      const necesarias = [
        ...new Set(
          [
            COLUMNAS_LINEA,
            COLUMNAS_ORDEN,
            COLUMNAS_PROVEEDOR,
            COLUMNAS_UNIDAD,
            COLUMNAS_ORGANISMO,
          ].flatMap(Object.keys),
        ),
      ];
      const faltantes = necesarias.filter((c) => !presentes.has(c));
      if (!presentes.has('Codigo'))
        throw new Error(
          `${mes}: el CSV no tiene la columna "Codigo"; ¿es el archivo de órdenes de compra?`,
        );
      const usadas = necesarias.filter((c) => presentes.has(c));
      await this.db.ejecutar(
        `CREATE OR REPLACE TEMP TABLE crudo AS SELECT ${usadas.map(ident).join(', ')} FROM ${lectura}`,
      );

      const select = (mapa: MapaColumnas): string =>
        [
          `${lit(mes)} AS mes`,
          ...Object.entries(mapa).map(([origen, destino]) => {
            if (!presentes.has(origen))
              return `NULL::${NUMERICAS.has(destino) ? 'DOUBLE' : 'VARCHAR'} AS ${destino}`;
            const col = ident(origen);
            return NUMERICAS.has(destino)
              ? `TRY_CAST(replace(${col}, ',', '.') AS DOUBLE) AS ${destino}`
              : `NULLIF(trim(regexp_replace(${col}, '[\\r\\n\\t]+', ' ', 'g')), '') AS ${destino}`;
          }),
        ].join(', ');

      this.paso(mes, 'Escribiendo líneas');
      await this.escribir('lineas', mes, `SELECT ${select(COLUMNAS_LINEA)} FROM crudo`);
      this.paso(mes, 'Escribiendo órdenes');
      await this.escribir(
        'ordenes',
        mes,
        `SELECT ${select(COLUMNAS_ORDEN)} FROM crudo QUALIFY row_number() OVER (PARTITION BY "Codigo") = 1`,
      );
      this.paso(mes, 'Escribiendo proveedores, unidades y organismos');
      await this.escribirDimension(
        'proveedores',
        mes,
        COLUMNAS_PROVEEDOR,
        'RutSucursal',
        presentes,
        select,
      );
      await this.escribirDimension(
        'unidades',
        mes,
        COLUMNAS_UNIDAD,
        'CodigoUnidadCompra',
        presentes,
        select,
      );
      await this.escribirDimension(
        'organismos',
        mes,
        COLUMNAS_ORGANISMO,
        'CodigoOrganismoPublico',
        presentes,
        select,
      );

      const [conteo] = await this.db.consultar<{ lineas: number; ordenes: number }>(
        `SELECT count(*)::INTEGER AS lineas, count(DISTINCT "Codigo")::INTEGER AS ordenes FROM crudo`,
      );
      this.logger.log(`${mes}: ${conteo?.lineas} líneas, ${conteo?.ordenes} órdenes`);
      return {
        mes,
        lineas: conteo?.lineas ?? 0,
        ordenes: conteo?.ordenes ?? 0,
        columnasFaltantes: faltantes,
      };
    } finally {
      await this.db.ejecutar('DROP TABLE IF EXISTS crudo');
      rmSync(csv, { force: true });
    }
  }

  private async escribirDimension(
    tabla: Tabla,
    mes: string,
    mapa: MapaColumnas,
    clave: string,
    presentes: ReadonlySet<string>,
    select: (m: MapaColumnas) => string,
  ): Promise<void> {
    if (!presentes.has(clave)) return;
    await this.escribir(
      tabla,
      mes,
      `SELECT ${select(mapa)} FROM crudo WHERE ${ident(clave)} IS NOT NULL QUALIFY row_number() OVER (PARTITION BY ${ident(clave)}) = 1`,
    );
  }

  private async escribir(tabla: Tabla, mes: string, consulta: string): Promise<void> {
    const dir = this.db.carpetaTabla(tabla);
    mkdirSync(dir, { recursive: true });
    const destino = join(dir, `mes=${mes}.parquet`);
    await this.db.ejecutar(
      `COPY (${consulta}) TO ${lit(destino)} (FORMAT parquet, COMPRESSION zstd)`,
    );
  }

  private paso(mes: string, paso: string): void {
    this.enCurso = { mes, paso };
    this.logger.log(`${mes}: ${paso}`);
  }
}
