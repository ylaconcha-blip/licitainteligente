import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { APP_CONFIG } from './app-config';

/** Rutas que necesitan el servidor: en la compilación estática llevan al Top. */
export const soloConServidor: CanMatchFn = () =>
  inject(APP_CONFIG).conServidor || inject(Router).createUrlTree(['/top']);
