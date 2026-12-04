import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

const numero = ({ value }: { value: unknown }) =>
  value === '' || value === undefined ? undefined : Number(value);

/** Campos de texto que acompañan a los archivos (multipart). */
export class AnalizarBasesDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  @Matches(/^[\w.-]*$/, { message: 'El ID de la licitación tiene caracteres no válidos.' })
  codigo?: string;

  @IsOptional()
  @Transform(numero)
  @IsNumber()
  @Min(0)
  montoEstimado?: number;

  @IsOptional()
  @IsISO8601({ strict: false })
  fechaCierre?: string;

  @IsOptional()
  @IsISO8601({ strict: false })
  fechaPreguntas?: string;
}
