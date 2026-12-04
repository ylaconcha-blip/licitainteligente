/** Compilación normal: la app la sirve el servidor de LicitaInteligente (tu Mac o el servidor remoto). */
export const environment = {
  /** Historial, ficha de bases, IA y sincronización de Guardadas necesitan el servidor. */
  conServidor: true,
} as const;
