import { Module } from '@nestjs/common';
import { AnthropicClient } from './anthropic.client.js';
import { BasesController } from './bases.controller.js';
import { BasesService } from './bases.service.js';
import { LectorDocumentos } from './lector-documentos.js';

@Module({
  controllers: [BasesController],
  providers: [BasesService, LectorDocumentos, AnthropicClient],
})
export class BasesModule {}
