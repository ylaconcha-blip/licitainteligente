import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import type { EstadoIngesta } from './ingesta.service.js';
import { IngestaService } from './ingesta.service.js';

@Controller('ingesta')
export class IngestaController {
  constructor(private readonly ingesta: IngestaService) {}

  @Get()
  estado(): EstadoIngesta {
    return this.ingesta.estado();
  }

  /** Carga en segundo plano los zips pendientes; el avance se consulta con GET. */
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  cargarPendientes(): { readonly pendientes: readonly string[] } {
    return this.ingesta.iniciarCargaPendientes();
  }
}
