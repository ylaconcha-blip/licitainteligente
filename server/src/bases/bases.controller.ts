import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { BasesService, type Expediente, type ResumenExpediente } from './bases.service.js';
import { AnalizarBasesDto } from './dto/analizar-bases.dto.js';

const MAX_ARCHIVOS = 8;
/** Anthropic acepta hasta ~32 MB por consulta; se deja margen para el base64. */
const MAX_BYTES_ARCHIVO = 20 * 1024 * 1024;
const MAX_BYTES_TOTAL = 22 * 1024 * 1024;

@Controller('bases')
export class BasesController {
  constructor(private readonly bases: BasesService) {}

  @Get('estado')
  estado(): { disponible: boolean } {
    return { disponible: this.bases.disponible };
  }

  /** Módulo 1: lee las bases y devuelve la ficha con citas, verificaciones y validaciones. */
  @Post('ficha')
  @UseInterceptors(
    FilesInterceptor('archivos', MAX_ARCHIVOS, { limits: { fileSize: MAX_BYTES_ARCHIVO } }),
  )
  analizar(
    @UploadedFiles() archivos: Express.Multer.File[] | undefined,
    @Body() dto: AnalizarBasesDto,
  ): Promise<Expediente> {
    const lista = archivos ?? [];
    const total = lista.reduce((s, a) => s + a.size, 0);
    if (total > MAX_BYTES_TOTAL) {
      throw new BadRequestException(
        `Los archivos suman ${Math.round(total / 1048576)} MB; el máximo por análisis es ${MAX_BYTES_TOTAL / 1048576} MB.`,
      );
    }
    return this.bases.analizar(
      lista.map((a) => ({
        nombre: Buffer.from(a.originalname, 'latin1').toString('utf8'),
        contenido: a.buffer,
      })),
      dto.codigo ?? '',
      {
        montoEstimado: dto.montoEstimado,
        fechaCierre: dto.fechaCierre,
        fechaPreguntas: dto.fechaPreguntas,
      },
    );
  }

  @Get('expedientes')
  listar(): Promise<ResumenExpediente[]> {
    return this.bases.listar();
  }

  @Get('expedientes/:id')
  leer(@Param('id') id: string): Promise<Expediente> {
    return this.bases.leer(id);
  }
}
