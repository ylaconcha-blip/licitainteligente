import { HttpErrorResponse } from '@angular/common/http';

/** La API respondió 429: cuota diaria o límite por minuto agotado. */
export class QuotaExceededError extends Error {
  constructor(servicio: string) {
    super(`${servicio}: límite de la API alcanzado (429). Espera unos minutos o hasta mañana.`);
  }
}

/** Mensaje legible para mostrar al usuario a partir de cualquier error. */
export function mensajeDeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Sin conexión con el servidor (red o CORS).';
    const detalle =
      typeof err.error === 'object' && err.error && 'error' in err.error
        ? JSON.stringify((err.error as { error: unknown }).error).slice(0, 160)
        : '';
    return `Error ${err.status} ${err.statusText}${detalle ? ': ' + detalle : ''}`;
  }
  return err instanceof Error ? err.message : String(err);
}

export const pausa = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
