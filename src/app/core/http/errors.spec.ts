import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from './errors';

describe('mensajeDeError', () => {
  it('usa el mensaje de NestJS', () => {
    const e = new HttpErrorResponse({
      status: 400,
      error: { message: 'Patrón de búsqueda inválido: x' },
    });
    expect(mensajeDeError(e)).toBe('Patrón de búsqueda inválido: x');
  });
  it('une los mensajes de validación', () => {
    const e = new HttpErrorResponse({ status: 400, error: { message: ['a', 'b'] } });
    expect(mensajeDeError(e)).toBe('a · b');
  });
  it('informa falta de conexión', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 0 }))).toContain('Sin conexión');
  });
});
