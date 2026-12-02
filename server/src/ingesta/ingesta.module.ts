import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { IngestaController } from './ingesta.controller.js';
import { IngestaService } from './ingesta.service.js';
import { ZipExtractor } from './zip-extractor.js';

@Module({
  imports: [DatabaseModule],
  controllers: [IngestaController],
  providers: [IngestaService, ZipExtractor],
  exports: [IngestaService],
})
export class IngestaModule {}
