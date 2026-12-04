import { Module } from '@nestjs/common';
import { IaModule } from '../ia/ia.module.js';
import { BasesController } from './bases.controller.js';
import { BasesService } from './bases.service.js';
import { LectorDocumentos } from './lector-documentos.js';

@Module({
  imports: [IaModule],
  controllers: [BasesController],
  providers: [BasesService, LectorDocumentos],
})
export class BasesModule {}
