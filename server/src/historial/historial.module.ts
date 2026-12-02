import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { HistorialController } from './historial.controller.js';
import { HistorialRepository } from './historial.repository.js';
import { HistorialService } from './historial.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [HistorialController],
  providers: [HistorialService, HistorialRepository],
})
export class HistorialModule {}
