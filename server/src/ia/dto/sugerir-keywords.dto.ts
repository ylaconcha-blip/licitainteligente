import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SugerirKeywordsDto {
  @IsString()
  @IsNotEmpty({ message: 'Escribe una descripción de la empresa.' })
  @MaxLength(2000)
  descripcion!: string;

  @IsString()
  @MaxLength(60)
  rubro!: string;
}
