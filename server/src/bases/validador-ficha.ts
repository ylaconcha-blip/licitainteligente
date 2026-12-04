import type { Documento } from './lector-documentos.js';
import type { Ficha, Fuente, Verificacion } from './ficha.js';

export type NivelValidacion = 'ok' | 'alerta' | 'info';

export interface Validacion {
  readonly nivel: NivelValidacion;
  readonly mensaje: string;
}

/** Datos de la ficha de Mercado Público que la app ya conoce (por el ID). */
export interface DatosMercadoPublico {
  readonly montoEstimado?: number;
  readonly fechaCierre?: string;
  readonly fechaPreguntas?: string;
}

const IVA = 1.19;
const HORAS_URGENTE = 72;

/** Normaliza para comparar citas: sin tildes, mayúsculas, signos ni espacios dobles. */
export function normalizarCita(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ%$]+/g, ' ')
    .trim();
}

/**
 * Busca la cita en el texto real de su página (y las vecinas, por saltos de página).
 * Las citas largas se aceptan si su primer tramo aparece: el modelo a veces recorta el final.
 */
export function verificarCita(f: Fuente, documentos: readonly Documento[]): Verificacion {
  if (!f.cita.trim()) return 'sin-cita';
  const doc = documentos.find((d) => d.nombre === f.archivo);
  if (!doc) return 'no-encontrada';
  const cita = normalizarCita(f.cita);
  if (doc.tipo === 'planilla') {
    return normalizarCita(doc.texto).includes(cita.slice(0, 60)) ? 'verificada' : 'no-encontrada';
  }
  if (doc.escaneado) return 'escaneado';
  const indices =
    f.pagina === null ? doc.paginas.map((_, i) => i) : [f.pagina - 2, f.pagina - 1, f.pagina];
  const texto = indices
    .filter((i) => i >= 0 && i < doc.paginas.length)
    .map((i) => normalizarCita(doc.paginas[i] ?? ''))
    .join(' ');
  const tramo = cita.length > 80 ? cita.slice(0, 80) : cita;
  return texto.includes(tramo) ? 'verificada' : 'no-encontrada';
}

/** Marca cada dato de la ficha con el resultado de verificar su cita. Devuelve el conteo. */
export function verificarFicha(
  ficha: Ficha,
  documentos: readonly Documento[],
): Record<Verificacion, number> {
  const conteo: Record<Verificacion, number> = {
    verificada: 0,
    'no-encontrada': 0,
    escaneado: 0,
    'sin-cita': 0,
  };
  const marcar = (f: Fuente & { verificacion?: Verificacion }) => {
    f.verificacion = verificarCita(f, documentos);
    conteo[f.verificacion]++;
  };
  Object.values(ficha.identificacion).forEach(marcar);
  marcar(ficha.presupuesto.total);
  marcar(ficha.presupuesto.incluyeImpuestos);
  ficha.presupuesto.lineas.forEach(marcar);
  marcar(ficha.adjudicacion.modalidad);
  marcar(ficha.adjudicacion.ofertasParciales);
  for (const grupo of [
    ficha.criterios,
    ficha.plazos,
    ficha.entrega,
    ficha.multas,
    ficha.garantias,
    ficha.exclusiones,
    ficha.requisitosEmpresa,
    ficha.productos,
  ]) {
    grupo.forEach(marcar);
  }
  return conteo;
}

/** Techo neto: el presupuesto sin IVA cuando lo incluye. null si no se sabe el total. */
export function techoNeto(ficha: Ficha): number | null {
  const total = ficha.presupuesto.total.valor;
  if (total === null) return null;
  return ficha.presupuesto.incluyeImpuestos.valor === 'si' ? Math.round(total / IVA) : total;
}

const pesos = (n: number) => `$${Math.round(n).toLocaleString('es-CL')}`;

/** Validaciones que hace el código, no el modelo. */
export function validarFicha(
  ficha: Ficha,
  conteo: Record<Verificacion, number>,
  mp: DatosMercadoPublico,
  ahora = new Date(),
): Validacion[] {
  const v: Validacion[] = [];

  const conPeso = ficha.criterios.filter((c) => c.peso !== null);
  const suma = conPeso.reduce((s, c) => s + (c.peso ?? 0), 0);
  if (!ficha.criterios.length) {
    v.push({ nivel: 'alerta', mensaje: 'No se encontraron criterios de evaluación.' });
  } else if (Math.abs(suma - 100) > 0.5) {
    v.push({ nivel: 'alerta', mensaje: `Los pesos de los criterios suman ${suma}%, no 100%.` });
  } else {
    v.push({ nivel: 'ok', mensaje: 'Los pesos de los criterios suman 100%.' });
  }
  for (const c of ficha.criterios.filter((x) => x.peso === null)) {
    v.push({ nivel: 'alerta', mensaje: `«${c.nombre}» se menciona sin ponderación.` });
  }

  const total = ficha.presupuesto.total.valor;
  const lineas = ficha.presupuesto.lineas.filter((l) => l.monto !== null);
  if (total !== null && lineas.length > 1) {
    const sumaLineas = lineas.reduce((s, l) => s + (l.monto ?? 0), 0);
    v.push(
      Math.abs(sumaLineas - total) <= Math.max(1, total * 0.001)
        ? { nivel: 'ok', mensaje: 'Las líneas suman el presupuesto total.' }
        : {
            nivel: 'alerta',
            mensaje: `Las líneas suman ${pesos(sumaLineas)} y el total dice ${pesos(total)}.`,
          },
    );
  }
  if (total !== null && mp.montoEstimado) {
    const neto = techoNeto(ficha) ?? total;
    const calza = [total, neto].some((x) => Math.abs(x - mp.montoEstimado!) <= x * 0.01);
    v.push(
      calza
        ? {
            nivel: 'ok',
            mensaje: 'El presupuesto coincide con el monto de la ficha de Mercado Público.',
          }
        : {
            nivel: 'alerta',
            mensaje: `Las bases dicen ${pesos(total)} y la ficha de Mercado Público ${pesos(mp.montoEstimado)}.`,
          },
    );
  }
  if (ficha.presupuesto.incluyeImpuestos.valor === 'no dice') {
    v.push({
      nivel: 'alerta',
      mensaje: 'Las bases no dicen si el presupuesto incluye impuestos: el techo neto es incierto.',
    });
  }

  for (const [nombre, fecha] of [
    ['El foro de preguntas', mp.fechaPreguntas],
    ['La recepción de ofertas', mp.fechaCierre],
  ] as const) {
    const t = fecha ? Date.parse(fecha) : NaN;
    if (Number.isNaN(t)) continue;
    const horas = (t - ahora.getTime()) / 3_600_000;
    if (horas < 0) v.push({ nivel: 'info', mensaje: `${nombre} ya cerró.` });
    else if (horas < HORAS_URGENTE) {
      v.push({ nivel: 'alerta', mensaje: `${nombre} cierra en ${Math.round(horas)} horas.` });
    }
  }

  if (!ficha.productos.length) {
    v.push({ nivel: 'alerta', mensaje: 'No se encontró la lista de productos.' });
  }
  const sinCantidad = ficha.productos.filter((p) => p.cantidad === null).length;
  if (sinCantidad) {
    v.push({ nivel: 'alerta', mensaje: `${sinCantidad} producto(s) sin cantidad.` });
  }

  if (conteo['no-encontrada']) {
    v.push({
      nivel: 'alerta',
      mensaje: `${conteo['no-encontrada']} cita(s) no aparecen tal cual en el documento: revísalas antes de usarlas.`,
    });
  }
  if (conteo.escaneado) {
    v.push({
      nivel: 'info',
      mensaje: `${conteo.escaneado} dato(s) vienen de páginas escaneadas: el modelo las leyó como imagen y sus citas no se pueden verificar automáticamente.`,
    });
  }
  return v;
}
