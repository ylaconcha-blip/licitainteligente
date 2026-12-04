import { fichaEjemplo } from '../../test/ficha-ejemplo.js';
import type { Documento } from './lector-documentos.js';
import { techoNeto, validarFicha, verificarCita, verificarFicha } from './validador-ficha.js';

const pdf: Documento = {
  tipo: 'pdf',
  nombre: 'bases.pdf',
  contenido: Buffer.alloc(0),
  escaneado: false,
  paginas: [
    'APRUEBA BASES ID: 1234-5-LE26 Municipalidad de Prueba Compra de cloro',
    'El presupuesto Máximo es de $1.190.000.- IMPUESTO INCLUIDO. Oferta Económica 70% Plazo de Entrega 30% presencia local',
    '450 UNIDADES CLORO LIQUIDO 10% BIDON 20 LITROS',
  ],
};

describe('verificación de citas', () => {
  it('encuentra la cita aunque cambien tildes, mayúsculas y signos', () => {
    expect(
      verificarCita(
        { cita: 'presupuesto maximo es de $1.190.000', pagina: 2, archivo: 'bases.pdf' },
        [pdf],
      ),
    ).toBe('verificada');
  });
  it('acepta un salto de página (página vecina)', () => {
    expect(
      verificarCita({ cita: '450 unidades cloro', pagina: 2, archivo: 'bases.pdf' }, [pdf]),
    ).toBe('verificada');
  });
  it('detecta una cita inventada', () => {
    expect(
      verificarCita({ cita: 'ALGUICIDA INVENTADO', pagina: 3, archivo: 'bases.pdf' }, [pdf]),
    ).toBe('no-encontrada');
  });
  it('no puede verificar un escaneado ni un archivo que no existe', () => {
    expect(
      verificarCita({ cita: 'x', pagina: 1, archivo: 'bases.pdf' }, [{ ...pdf, escaneado: true }]),
    ).toBe('escaneado');
    expect(verificarCita({ cita: 'x', pagina: 1, archivo: 'otro.pdf' }, [pdf])).toBe(
      'no-encontrada',
    );
  });
});

describe('validaciones de la ficha', () => {
  it('calcula el techo neto y detecta pesos, criterios sin ponderación y citas falsas', () => {
    const ficha = fichaEjemplo();
    const conteo = verificarFicha(ficha, [pdf]);
    expect(techoNeto(ficha)).toBe(1_000_000);
    expect(conteo['no-encontrada']).toBe(1);
    const v = validarFicha(ficha, conteo, { montoEstimado: 1_000_000 }).map(
      (x) => `${x.nivel}: ${x.mensaje}`,
    );
    expect(v).toContain('ok: Los pesos de los criterios suman 100%.');
    expect(v).toContain('alerta: «Presencia local» se menciona sin ponderación.');
    expect(v).toContain('ok: El presupuesto coincide con el monto de la ficha de Mercado Público.');
    expect(v).toContain('alerta: 1 producto(s) sin cantidad.');
    expect(v.some((x) => x.startsWith('alerta: 1 cita(s) no aparecen'))).toBe(true);
  });

  it('avisa los plazos a menos de 72 horas', () => {
    const ficha = fichaEjemplo();
    const ahora = new Date('2026-12-04T10:00:00');
    const v = validarFicha(
      ficha,
      verificarFicha(ficha, [pdf]),
      { fechaPreguntas: '2026-12-05T10:00:00' },
      ahora,
    );
    expect(v.map((x) => x.mensaje)).toContain('El foro de preguntas cierra en 24 horas.');
  });
});
