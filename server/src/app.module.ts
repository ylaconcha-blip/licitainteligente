import { DynamicModule, Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { existsSync } from 'node:fs';
import { cargarConfig } from './config/app-config.js';
import { ConfigModule } from './config/config.module.js';
import { BasesModule } from './bases/bases.module.js';
import { DatabaseModule } from './database/database.module.js';
import { GuardadasModule } from './guardadas/guardadas.module.js';
import { IaModule } from './ia/ia.module.js';
import { HistorialModule } from './historial/historial.module.js';
import { IngestaModule } from './ingesta/ingesta.module.js';

/** Si existe el build de la app web, se sirve en la raíz: http://localhost:3000 abre la app completa. */
function webEstatica(): DynamicModule[] {
  const carpeta = cargarConfig().carpetaWeb;
  return existsSync(carpeta)
    ? [ServeStaticModule.forRoot({ rootPath: carpeta, exclude: ['/api/{*rest}'] })]
    : [];
}

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    IngestaModule,
    HistorialModule,
    GuardadasModule,
    BasesModule,
    IaModule,
    ...webEstatica(),
  ],
})
export class AppModule {}
