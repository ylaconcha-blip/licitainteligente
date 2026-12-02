import { Global, Module } from '@nestjs/common';
import { APP_CONFIG, cargarConfig } from './app-config.js';

/**
 * Única excepción a "no @Global()": la configuración es inmutable y la usan todos los módulos.
 */
@Global()
@Module({
  providers: [{ provide: APP_CONFIG, useFactory: () => cargarConfig() }],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
