/**
 * Ficha de bases (Módulo 1), tal como la entrega el servidor local.
 * Mismo contrato que server/src/bases/ficha.ts y bases.service.ts.
 */

export type Verificacion = 'verificada' | 'no-encontrada' | 'escaneado' | 'sin-cita';

export interface Fuente {
  readonly cita: string;
  readonly pagina: number | null;
  readonly archivo: string;
  readonly verificacion?: Verificacion;
}

export interface Dato<T = string> extends Fuente {
  readonly valor: T | null;
}

export interface LineaPresupuesto extends Fuente {
  readonly linea: string;
  readonly monto: number | null;
}

export interface Criterio extends Fuente {
  readonly nombre: string;
  readonly peso: number | null;
  readonly formula: string;
  readonly documentos: readonly string[];
}

export interface ItemTexto extends Fuente {
  readonly titulo: string;
  readonly detalle: string;
}

export interface RequisitoEmpresa extends Fuente {
  readonly requisito: string;
  readonly efecto: string;
}

export interface ProductoBases extends Fuente {
  readonly linea: string;
  readonly descripcion: string;
  readonly cantidad: number | null;
  readonly unidad: string;
  readonly marcaReferencial: string;
}

export interface AlertaForo {
  readonly pregunta: string;
  readonly motivo: string;
  readonly fuentes: readonly Fuente[];
}

export interface FichaBases {
  readonly identificacion: Readonly<
    Record<'codigo' | 'organismo' | 'unidadCompradora' | 'nombre' | 'tipo' | 'fechaDecreto', Dato>
  >;
  readonly presupuesto: {
    readonly total: Dato<number>;
    readonly incluyeImpuestos: Dato;
    readonly lineas: readonly LineaPresupuesto[];
  };
  readonly adjudicacion: { readonly modalidad: Dato; readonly ofertasParciales: Dato };
  readonly criterios: readonly Criterio[];
  readonly plazos: readonly ItemTexto[];
  readonly entrega: readonly ItemTexto[];
  readonly multas: readonly ItemTexto[];
  readonly garantias: readonly ItemTexto[];
  readonly exclusiones: readonly ItemTexto[];
  readonly requisitosEmpresa: readonly RequisitoEmpresa[];
  readonly productos: readonly ProductoBases[];
  readonly alertasForo: readonly AlertaForo[];
}

export interface ValidacionFicha {
  readonly nivel: 'ok' | 'alerta' | 'info';
  readonly mensaje: string;
}

export interface Expediente {
  readonly id: string;
  readonly codigo: string;
  readonly creado: string;
  readonly modelo: string;
  readonly tokens: { readonly entrada: number; readonly salida: number };
  readonly archivos: readonly {
    readonly nombre: string;
    readonly tipo: 'pdf' | 'planilla';
    readonly paginas: number | null;
    readonly escaneado: boolean;
  }[];
  readonly ficha: FichaBases;
  readonly techoNeto: number | null;
  readonly verificacion: Readonly<Record<Verificacion, number>>;
  readonly validaciones: readonly ValidacionFicha[];
}

export interface ResumenExpediente {
  readonly id: string;
  readonly codigo: string;
  readonly creado: string;
  readonly nombre: string | null;
}

/** Datos de la ficha de Mercado Público que se envían para contrastar con las bases. */
export interface DatosMpBases {
  readonly montoEstimado?: number;
  readonly fechaCierre?: string;
  readonly fechaPreguntas?: string;
}
