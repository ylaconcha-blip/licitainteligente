import { Module } from '@nestjs/common';
import { GuardadasController } from './guardadas.controller.js';
import { GuardadasRepository } from './guardadas.repository.js';
import { GuardadasService } from './guardadas.service.js';

@Module({
  controllers: [GuardadasController],
  providers: [GuardadasService, GuardadasRepository],
})
export class GuardadasModule {}
