/**
 * Compilación estática (`npm run build:estatico`): para hosting compartido sin Node.
 * Funciona todo lo que corre en el navegador; lo que necesita el servidor se oculta.
 */
export const environment = {
  conServidor: false,
} as const;
