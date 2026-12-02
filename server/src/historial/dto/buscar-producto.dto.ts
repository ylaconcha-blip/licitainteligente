import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/**
 * Búsqueda de un producto en las líneas de órdenes de compra.
 * Los patrones son expresiones regulares (RE2) y no distinguen mayúsculas.
 * Es la "especificación de búsqueda" del normalizador de productos.
 */
export class BuscarProductoDto {
  /** Debe aparecer en la especificación. Ej: "TERCIADO.{0,40}18\s?MM" */
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  incluye!: string;

  /** También debe aparecer. Ej: "20 ?(LT|L\b|LITRO)" */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  requiere?: string;

  /** No debe aparecer. Ej: "MARINO|FENOL" */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  excluye?: string;

  /** Texto contenido en el nombre de la región de la unidad compradora. */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  region?: string;

  /** Código exacto o parte del nombre del organismo comprador. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  organismo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precioMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precioMax?: number;

  /** Últimos N meses cargados (por defecto 12). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(36)
  meses?: number;
}
