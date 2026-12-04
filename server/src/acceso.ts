import type { NextFunction, Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';

/** Compara sin filtrar por tiempo cuántos caracteres coinciden. */
function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Protege todo el servidor (app web y API) con usuario y clave (HTTP Basic).
 * El navegador pide los datos una vez y los reenvía solo en cada llamada.
 * Debe ir detrás de HTTPS: Basic envía la clave codificada, no cifrada.
 */
export function exigirAcceso(usuario: string, clave: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const [tipo, valor] = (req.headers.authorization ?? '').split(' ');
    if (tipo === 'Basic' && valor) {
      const texto = Buffer.from(valor, 'base64').toString('utf8');
      const i = texto.indexOf(':');
      if (i > 0 && iguales(texto.slice(0, i), usuario) && iguales(texto.slice(i + 1), clave)) {
        next();
        return;
      }
    }
    res.setHeader('WWW-Authenticate', 'Basic realm="LicitaInteligente beta", charset="UTF-8"');
    res.status(401).send('Acceso restringido a betatesters.');
  };
}
