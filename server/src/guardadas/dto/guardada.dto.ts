import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsISO8601,
  IsNumber,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  ESTADOS_GUARDADA,
  TIPOS_GUARDADA,
  type EstadoGuardada,
  type Guardada,
  type TipoGuardada,
} from '../guardada.js';

const TEXTO = 500;

export class GuardadaDto implements Guardada {
  @IsString() @MaxLength(80) id!: string;
  @IsIn(TIPOS_GUARDADA) tipo!: TipoGuardada;
  @IsString() @MaxLength(60) codigo!: string;
  @IsString() @MaxLength(TEXTO) nombre!: string;
  @IsString() @MaxLength(TEXTO) organismo!: string;
  @IsString() @MaxLength(120) region!: string;
  @IsNumber() monto!: number;
  @IsString() @MaxLength(20) empresaRut!: string;
  @IsString() @MaxLength(120) empresaNombre!: string;
  @IsString() @MaxLength(40) fechaCierre!: string;
  @IsString() @MaxLength(40) fechaPreguntas!: string;
  @IsString() @MaxLength(TEXTO) link!: string;
  @IsIn(ESTADOS_GUARDADA) estado!: EstadoGuardada;
  @IsString() @MaxLength(4000) nota!: string;
  @IsString() @MaxLength(60) estadoMp!: string;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(TEXTO, { each: true })
  cambios!: string[];
  @IsISO8601() guardadaEn!: string;
  @IsISO8601() actualizadoEn!: string;
  @IsBoolean() eliminada!: boolean;
}

export class SincronizarGuardadasDto {
  @IsArray()
  @ArrayMaxSize(2000)
  @ValidateNested({ each: true })
  @Type(() => GuardadaDto)
  items!: GuardadaDto[];
}
