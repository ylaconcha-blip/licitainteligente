import type { NextFunction, Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { isIPv4 } from 'node:net';

/** Compara sin filtrar por tiempo cuántos caracteres coinciden. */
function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * ¿La dirección es de este equipo o de una red privada (casa, oficina)? Cubre IPv4 privadas
 * (10/8, 172.16/12, 192.168/16), loopback, enlace local e IPv6 locales. No incluye 100.64/10
 * (CGNAT de Starlink y otros): esa red es del proveedor, no de la casa.
 */
export function esDireccionLocal(direccion: string | undefined): boolean {
  if (!direccion) return false;
  const ip = direccion.startsWith('::ffff:') ? direccion.slice(7) : direccion;
  if (isIPv4(ip)) {
    const [a = 0, b = 0] = ip.split('.').map(Number);
    return (
      a === 10 ||
      a === 127 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254)
    );
  }
  const v6 = ip.toLowerCase();
  return v6 === '::1' || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6);
}

/**
 * Una petición que pasó por un proxy (Caddy, nginx) llega desde la dirección del proxy, que
 * suele ser privada. Esas nunca cuentan como red local: así la excepción no abre un hosting.
 */
function pasoPorProxy(req: Request): boolean {
  return Boolean(
    req.headers['x-forwarded-for'] || req.headers['forwarded'] || req.headers['x-real-ip'],
  );
}

export interface ReglasAcceso {
  /** Usuario y clave (HTTP Basic); null si no se definió LI_CLAVE. */
  readonly acceso: { readonly usuario: string; readonly clave: string } | null;
  /** Equipos de la red local entran sin clave (LI_RED_LOCAL_SIN_CLAVE=1). */
  readonly redLocalSinClave: boolean;
}

/**
 * Protege todo el servidor (app web y API). Con la excepción de red local activa, los equipos
 * de la casa entran directo; el resto necesita usuario y clave, y si no hay clave definida se
 * rechaza. El navegador pide los datos una vez y los reenvía solo en cada llamada. En un
 * hosting debe ir detrás de HTTPS: Basic envía la clave codificada, no cifrada.
 */
export function controlarAcceso(reglas: ReglasAcceso) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (
      reglas.redLocalSinClave &&
      !pasoPorProxy(req) &&
      esDireccionLocal(req.socket.remoteAddress)
    ) {
      next();
      return;
    }
    if (!reglas.acceso) {
      res.status(403).send('Acceso solo desde la red local.');
      return;
    }
    const [tipo, valor] = (req.headers.authorization ?? '').split(' ');
    if (tipo === 'Basic' && valor) {
      const texto = Buffer.from(valor, 'base64').toString('utf8');
      const i = texto.indexOf(':');
      if (
        i > 0 &&
        iguales(texto.slice(0, i), reglas.acceso.usuario) &&
        iguales(texto.slice(i + 1), reglas.acceso.clave)
      ) {
        next();
        return;
      }
    }
    res.setHeader('WWW-Authenticate', 'Basic realm="LicitaInteligente beta", charset="UTF-8"');
    res.status(401).send('Acceso restringido a betatesters.');
  };
}
