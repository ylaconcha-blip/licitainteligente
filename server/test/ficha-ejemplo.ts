import type { Ficha } from '../src/bases/ficha.js';

const f = (cita: string, pagina: number | null, archivo = 'bases.pdf') => ({
  cita,
  pagina,
  archivo,
});
const nada = { valor: null, cita: '', pagina: null, archivo: '' };

/** Ficha como la devolvería el modelo para el PDF de prueba. */
export function fichaEjemplo(): Ficha {
  return {
    identificacion: {
      codigo: { valor: '1234-5-LE26', ...f('ID: 1234-5-LE26', 1) },
      organismo: { valor: 'Municipalidad de Prueba', ...f('Municipalidad de Prueba', 1) },
      unidadCompradora: { ...nada },
      nombre: { valor: 'Compra de cloro', ...f('Compra de cloro', 1) },
      tipo: { ...nada },
      fechaDecreto: { ...nada },
    },
    presupuesto: {
      total: { valor: 1_190_000, ...f('presupuesto maximo es de $1.190.000 impuesto incluido', 2) },
      incluyeImpuestos: { valor: 'si', ...f('impuesto incluido', 2) },
      lineas: [],
    },
    adjudicacion: { modalidad: { ...nada }, ofertasParciales: { ...nada } },
    criterios: [
      {
        nombre: 'Precio',
        peso: 70,
        formula: 'menor precio x 70',
        documentos: [],
        ...f('Oferta Economica 70%', 2),
      },
      { nombre: 'Plazo', peso: 30, formula: '', documentos: [], ...f('Plazo de entrega 30%', 2) },
      {
        nombre: 'Presencia local',
        peso: null,
        formula: '',
        documentos: [],
        ...f('presencia local', 2),
      },
    ],
    plazos: [],
    entrega: [],
    multas: [],
    garantias: [],
    exclusiones: [],
    requisitosEmpresa: [],
    productos: [
      {
        linea: '1',
        descripcion: 'Cloro liquido 10% bidon 20 litros',
        cantidad: 450,
        unidad: 'unidades',
        marcaReferencial: '',
        ...f('450 UNIDADES CLORO LIQUIDO', 3),
      },
      {
        linea: '2',
        descripcion: 'Alguicida',
        cantidad: null,
        unidad: '',
        marcaReferencial: '',
        ...f('ALGUICIDA INVENTADO', 3),
      },
    ],
    alertasForo: [],
  };
}
