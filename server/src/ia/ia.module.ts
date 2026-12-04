import { Module } from '@nestjs/common';
import { AnthropicClient } from './anthropic.client.js';
import { IaController } from './ia.controller.js';
import { IaService } from './ia.service.js';

/** Acceso a la API de Anthropic. La clave solo vive en el servidor. */
@Module({
  controllers: [IaController],
  providers: [AnthropicClient, IaService],
  exports: [AnthropicClient],
})
export class IaModule {}
