import { Module } from '@nestjs/common';
import { DuckDbService } from './duckdb.service.js';

@Module({ providers: [DuckDbService], exports: [DuckDbService] })
export class DatabaseModule {}
