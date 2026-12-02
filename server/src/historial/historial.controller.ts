import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { BuscarProductoDto } from './dto/buscar-producto.dto.js';
import { HistorialService } from './historial.service.js';
import {
  EstadoBase,
  FichaProveedor,
  OrganismoEncontrado,
  ResultadoProducto,
} from './historial.types.js';

@Controller('historial')
export class HistorialController {
  constructor(private readonly historial: HistorialService) {}

  @Get('estado')
  estado(): Promise<EstadoBase> {
    return this.historial.estado();
  }

  /** POST porque es una consulta con varios patrones; no modifica nada. */
  @Post('productos/buscar')
  @HttpCode(HttpStatus.OK)
  buscarProducto(@Body() dto: BuscarProductoDto): Promise<ResultadoProducto> {
    return this.historial.buscarProducto(dto);
  }

  @Get('proveedores/:rut')
  fichaProveedor(@Param('rut') rut: string): Promise<FichaProveedor> {
    return this.historial.fichaProveedor(rut.trim());
  }

  @Get('organismos')
  buscarOrganismos(@Query('q') q = ''): Promise<OrganismoEncontrado[]> {
    return this.historial.buscarOrganismos(q);
  }
}
