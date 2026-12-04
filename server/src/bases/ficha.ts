/**
 * Ficha de bases (Módulo 1). Cada dato lleva su cita textual, página y archivo,
 * para verificarlo en segundos. Este archivo define el contrato con la app web
 * y el esquema que se le exige al modelo.
 */

/** Ubicación de un dato en los documentos. */
export interface Fuente {
  /** Texto copiado tal cual del documento (vacío si el dato no aparece). */
  readonly cita: string;
  /** Página del PDF, desde 1. null en Excel o si no aparece. */
  readonly pagina: number | null;
  /** Nombre del archivo donde está. */
  readonly archivo: string;
}

/** Resultado de buscar la cita en el texto real del documento. */
export type Verificacion = 'verificada' | 'no-encontrada' | 'escaneado' | 'sin-cita';

export interface Dato<T = string> extends Fuente {
  /** null: no aparece en los documentos. */
  readonly valor: T | null;
  verificacion?: Verificacion;
}

export interface LineaPresupuesto extends Fuente {
  readonly linea: string;
  readonly monto: number | null;
  verificacion?: Verificacion;
}

export interface Criterio extends Fuente {
  readonly nombre: string;
  /** Porcentaje (70 = 70%). null si se menciona sin ponderación. */
  readonly peso: number | null;
  readonly formula: string;
  readonly documentos: readonly string[];
  verificacion?: Verificacion;
}

export interface ItemTexto extends Fuente {
  readonly titulo: string;
  readonly detalle: string;
  verificacion?: Verificacion;
}

export interface RequisitoEmpresa extends Fuente {
  readonly requisito: string;
  /** Qué mueve: "2% del puntaje", "admisibilidad", etc. */
  readonly efecto: string;
  verificacion?: Verificacion;
}

export interface Producto extends Fuente {
  readonly linea: string;
  readonly descripcion: string;
  readonly cantidad: number | null;
  readonly unidad: string;
  readonly marcaReferencial: string;
  verificacion?: Verificacion;
}

export interface AlertaForo {
  /** Redactada como pregunta para el foro. */
  readonly pregunta: string;
  readonly motivo: string;
  readonly fuentes: readonly Fuente[];
}

export interface Ficha {
  readonly identificacion: {
    readonly codigo: Dato;
    readonly organismo: Dato;
    readonly unidadCompradora: Dato;
    readonly nombre: Dato;
    readonly tipo: Dato;
    readonly fechaDecreto: Dato;
  };
  readonly presupuesto: {
    readonly total: Dato<number>;
    /** "si" | "no" | "no dice" */
    readonly incluyeImpuestos: Dato;
    readonly lineas: LineaPresupuesto[];
  };
  readonly adjudicacion: {
    /** "por línea" | "por producto" | "total" | texto de las bases */
    readonly modalidad: Dato;
    readonly ofertasParciales: Dato;
  };
  readonly criterios: Criterio[];
  readonly plazos: ItemTexto[];
  readonly entrega: ItemTexto[];
  readonly multas: ItemTexto[];
  readonly garantias: ItemTexto[];
  readonly exclusiones: ItemTexto[];
  readonly requisitosEmpresa: RequisitoEmpresa[];
  readonly productos: Producto[];
  readonly alertasForo: AlertaForo[];
}

// ---------- Esquema JSON que se exige al modelo (herramienta "registrar_ficha") ----------

const fuente = {
  cita: {
    type: 'string',
    description:
      'Texto copiado EXACTAMENTE del documento, sin parafrasear, máximo 300 caracteres. Vacío si no aparece.',
  },
  pagina: {
    type: ['integer', 'null'],
    description: 'Página del PDF (desde 1) donde está la cita. null en Excel o si no aparece.',
  },
  archivo: { type: 'string', description: 'Nombre exacto del archivo donde está la cita.' },
} as const;

const req = ['cita', 'pagina', 'archivo'] as const;

const dato = (valor: object, descripcion: string) => ({
  type: 'object',
  description: descripcion,
  properties: { valor: { ...valor, description: 'null si no aparece' }, ...fuente },
  required: ['valor', ...req],
});

const texto = { type: ['string', 'null'] };
const lista = (propiedades: Record<string, object>, requeridas: string[], descripcion: string) => ({
  type: 'array',
  description: descripcion,
  items: {
    type: 'object',
    properties: { ...propiedades, ...fuente },
    required: [...requeridas, ...req],
  },
});
const itemTexto = (descripcion: string) =>
  lista(
    { titulo: { type: 'string' }, detalle: { type: 'string' } },
    ['titulo', 'detalle'],
    descripcion,
  );

export const ESQUEMA_FICHA = {
  type: 'object',
  properties: {
    identificacion: {
      type: 'object',
      properties: {
        codigo: dato(texto, 'ID de la licitación (ej. 2467-125-LE26)'),
        organismo: dato(texto, 'Organismo comprador'),
        unidadCompradora: dato(texto, 'Unidad o dirección que compra'),
        nombre: dato(texto, 'Nombre de la licitación'),
        tipo: dato(texto, 'Tipo: L1, LE, LP, LQ, LR u otro, tal como lo dicen las bases'),
        fechaDecreto: dato(texto, 'Fecha del decreto o resolución que aprueba las bases'),
      },
      required: ['codigo', 'organismo', 'unidadCompradora', 'nombre', 'tipo', 'fechaDecreto'],
    },
    presupuesto: {
      type: 'object',
      properties: {
        total: dato({ type: ['number', 'null'] }, 'Presupuesto total en pesos, como número'),
        incluyeImpuestos: dato(
          { type: ['string', 'null'], enum: ['si', 'no', 'no dice', null] },
          '¿El presupuesto incluye impuestos?',
        ),
        lineas: lista(
          { linea: { type: 'string' }, monto: { type: ['number', 'null'] } },
          ['linea', 'monto'],
          'Monto por línea si las bases lo detallan. Vacío si hay un solo monto.',
        ),
      },
      required: ['total', 'incluyeImpuestos', 'lineas'],
    },
    adjudicacion: {
      type: 'object',
      properties: {
        modalidad: dato(texto, 'Cómo se adjudica: por línea, por producto o total'),
        ofertasParciales: dato(texto, '¿Se permiten ofertas parciales dentro de una línea?'),
      },
      required: ['modalidad', 'ofertasParciales'],
    },
    criterios: lista(
      {
        nombre: { type: 'string' },
        peso: {
          type: ['number', 'null'],
          description: 'Porcentaje (70 = 70%). null si se menciona sin ponderación.',
        },
        formula: { type: 'string', description: 'Fórmula o tabla de puntaje, resumida fielmente' },
        documentos: { type: 'array', items: { type: 'string' } },
      },
      ['nombre', 'peso', 'formula', 'documentos'],
      'Todos los criterios de evaluación, incluidos los que se mencionan sin ponderación.',
    ),
    plazos: itemTexto(
      'Cierre de preguntas/foro, cierre de ofertas, plazo máximo de entrega, vigencia de la oferta, plazo de pago. detalle tal como lo dicen (fecha o regla relativa).',
    ),
    entrega: itemTexto(
      'Lugar de entrega, entregas parciales, carga y descarga, costo de transporte.',
    ),
    multas: itemTexto('Multas: % por día, tope, causal de término.'),
    garantias: itemTexto(
      'Garantías de seriedad, fiel cumplimiento y de productos. Si las bases no exigen ninguna, un solo ítem que lo diga con su cita o, si no hay texto, cita vacía.',
    ),
    exclusiones: itemTexto(
      'Causales de inadmisibilidad o fuera de bases, artículo 9 (empresas relacionadas), documentos cuya falta deja fuera.',
    ),
    requisitosEmpresa: lista(
      {
        requisito: { type: 'string' },
        efecto: {
          type: 'string',
          description: 'Qué mueve: "admisibilidad", "5% del puntaje", etc.',
        },
      },
      ['requisito', 'efecto'],
      'Todo lo que se exige del oferente (registros, patentes, programas, anexos, plazos ofertados). NO evalúes si la empresa lo cumple.',
    ),
    productos: lista(
      {
        linea: { type: 'string' },
        descripcion: { type: 'string' },
        cantidad: { type: ['number', 'null'] },
        unidad: { type: 'string' },
        marcaReferencial: { type: 'string' },
      },
      ['linea', 'descripcion', 'cantidad', 'unidad', 'marcaReferencial'],
      'Todos los productos o servicios pedidos, uno por fila, con la cantidad tal como aparece.',
    ),
    alertasForo: {
      type: 'array',
      description:
        'Contradicciones internas o entre documentos, cantidades o unidades incoherentes, especificaciones incompletas, criterios sin ponderación. Cada una redactada como pregunta para el foro.',
      items: {
        type: 'object',
        properties: {
          pregunta: { type: 'string' },
          motivo: { type: 'string' },
          fuentes: {
            type: 'array',
            items: { type: 'object', properties: fuente, required: [...req] },
          },
        },
        required: ['pregunta', 'motivo', 'fuentes'],
      },
    },
  },
  required: [
    'identificacion',
    'presupuesto',
    'adjudicacion',
    'criterios',
    'plazos',
    'entrega',
    'multas',
    'garantias',
    'exclusiones',
    'requisitosEmpresa',
    'productos',
    'alertasForo',
  ],
} as const;
