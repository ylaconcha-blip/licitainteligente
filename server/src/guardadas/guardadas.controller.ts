import { Body, Controller, Get, Put } from '@nestjs/common';
import { SincronizarGuardadasDto } from './dto/guardada.dto.js';
import type { Guardada } from './guardada.js';
import { GuardadasService } from './guardadas.service.js';

@Controller('guardadas')
export class GuardadasController {
  constructor(private readonly guardadas: GuardadasService) {}

  @Get()
  listar(): Promise<Guardada[]> {
    return this.guardadas.listar();
  }

  /** Envía la lista del navegador; responde la lista unida (gana el cambio más reciente). */
  @Put()
  sincronizar(@Body() dto: SincronizarGuardadasDto): Promise<Guardada[]> {
    return this.guardadas.sincronizar(dto.items);
  }
}
