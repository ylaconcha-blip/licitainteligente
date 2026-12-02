import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DuckDBConnection, DuckDBInstance, DuckDBValue } from '@duckdb/node-api';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

export type FilaSql = Record<string, unknown>;
/** Parámetros posicionales ($1…) o con nombre ($nombre). */
export type ParametrosSql = DuckDBValue[] | Record<string, DuckDBValue>;

/** Tablas Parquet que forman la base. Cada una tiene un archivo por mes. */
export const TABLAS = ['lineas', 'ordenes', 'proveedores', 'unidades', 'organismos'] as const;
export type Tabla = (typeof TABLAS)[number];

/**
 * Conexión DuckDB en memoria sobre los Parquet del disco.
 * Expone vistas: lineas, ordenes, proveedores (registro más reciente por RUT),
 * unidades y organismos (más recientes por código).
 */
@Injectable()
export class DuckDbService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DuckDbService.name);
  private instancia?: DuckDBInstance;
  private conexion?: DuckDBConnection;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async onModuleInit(): Promise<void> {
    this.instancia = await DuckDBInstance.create(':memory:');
    this.conexion = await this.instancia.connect();
    const temporal = join(this.config.carpetaParquet, '..', 'tmp');
    mkdirSync(temporal, { recursive: true });
    await this.conexion.run(`SET memory_limit='${this.config.memoriaDuckDb}'`);
    await this.conexion.run(`SET temp_directory='${temporal.replaceAll("'", "''")}'`);
    await this.refrescarVistas();
  }

  onModuleDestroy(): void {
    this.conexion?.closeSync();
    this.instancia?.closeSync();
  }

  /** Ejecuta una consulta parametrizada y devuelve objetos JS. */
  async consultar<T extends FilaSql>(sql: string, parametros: ParametrosSql = []): Promise<T[]> {
    const lector = await this.conexionActiva().runAndReadAll(sql, parametros);
    return lector.getRowObjectsJS() as T[];
  }

  async ejecutar(sql: string, parametros: ParametrosSql = []): Promise<void> {
    await this.conexionActiva().run(sql, parametros);
  }

  carpetaTabla(tabla: Tabla): string {
    return join(this.config.carpetaParquet, tabla);
  }

  mesesCargados(): string[] {
    const dir = this.carpetaTabla('lineas');
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .map((f) => /^mes=(\d{4}-\d{2})\.parquet$/.exec(f)?.[1])
      .filter((m): m is string => !!m)
      .sort();
  }

  tieneDatos(): boolean {
    return this.mesesCargados().length > 0;
  }

  /** Vuelve a crear las vistas; llamar después de cada carga. */
  async refrescarVistas(): Promise<void> {
    if (!this.tieneDatos()) {
      this.logger.warn(
        `Sin datos en ${this.config.carpetaParquet}. Deja zips en ${this.config.carpetaZips} y carga.`,
      );
      return;
    }
    const ruta = (t: Tabla): string =>
      `'${join(this.carpetaTabla(t), '*.parquet').replaceAll("'", "''")}'`;
    const leer = (t: Tabla): string => `read_parquet(${ruta(t)}, union_by_name = true)`;
    await this.ejecutar(`CREATE OR REPLACE VIEW lineas AS SELECT * FROM ${leer('lineas')}`);
    await this.ejecutar(`CREATE OR REPLACE VIEW ordenes AS SELECT * FROM ${leer('ordenes')}`);
    await this.ejecutar(
      `CREATE OR REPLACE VIEW proveedores AS SELECT * FROM ${leer('proveedores')}
       QUALIFY row_number() OVER (PARTITION BY rut_proveedor ORDER BY mes DESC) = 1`,
    );
    await this.ejecutar(
      `CREATE OR REPLACE VIEW unidades AS SELECT * FROM ${leer('unidades')}
       QUALIFY row_number() OVER (PARTITION BY codigo_unidad ORDER BY mes DESC) = 1`,
    );
    await this.ejecutar(
      `CREATE OR REPLACE VIEW organismos AS SELECT * FROM ${leer('organismos')}
       QUALIFY row_number() OVER (PARTITION BY codigo_organismo ORDER BY mes DESC) = 1`,
    );
  }

  private conexionActiva(): DuckDBConnection {
    if (!this.conexion) throw new Error('DuckDB no está inicializado');
    return this.conexion;
  }
}
