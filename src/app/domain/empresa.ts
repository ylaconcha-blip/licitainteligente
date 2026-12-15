import { Concepto, Prioridad, todosLosTerminos } from './mapa-busqueda';
import { conceptoDelTesauro } from './tesauro';

export interface Empresa {
  readonly id: string;
  readonly nombre: string;
  readonly rut: string;
  readonly descripcion: string;
  readonly experienciaAnios: number;
  readonly montoMaximo: number;
  readonly rubro: string;
  /** Mapa de búsqueda: lo que hace la empresa, por conceptos con términos y códigos ONU. */
  readonly conceptos: readonly Concepto[];
  /** Términos que sacan una licitación del Top aunque calce con el mapa. */
  readonly exclusiones: string;
  readonly color: string;
}

export const EMPRESA_COLORES = [
  '#185FA5',
  '#3B6D11',
  '#854F0B',
  '#A32D2D',
  '#5046AD',
  '#085041',
] as const;

export const RUBROS = [
  'comunicaciones',
  'industrial',
  'salud',
  'agricola',
  'tecnologia',
  'servicios',
  'otro',
] as const;

/** Términos del mapa tal como los escribió el usuario (para mostrar o buscar en APIs). */
export function listarTerminos(empresa: Pick<Empresa, 'conceptos'> | null | undefined): string[] {
  return todosLosTerminos(empresa?.conceptos ?? []);
}

/** Empresa como pudo quedar guardada en versiones anteriores (keywords sueltas, subrubros). */
export type EmpresaGuardada = Partial<Omit<Empresa, 'conceptos'>> &
  Pick<Empresa, 'id' | 'nombre'> & {
    readonly conceptos?: readonly ConceptoGuardado[];
    readonly keywords?: string;
    readonly subrubros?: unknown;
    readonly codigosOnu?: string;
  };

type ConceptoGuardado = Omit<Concepto, 'codigos'> & { readonly codigos?: string };

const conceptoMigrado = (nombre: string, terminos: string, codigos = ''): Concepto => ({
  nombre,
  prioridad: 'media' satisfies Prioridad,
  terminos,
  codigos,
});

/**
 * Completa campos agregados en versiones posteriores sin perder nada: las keywords sueltas pasan
 * a un concepto "Keywords anteriores" y los códigos ONU de la empresa a "Códigos ONU anteriores".
 */
export function completarEmpresa(e: EmpresaGuardada): Empresa {
  const conceptos: Concepto[] = e.conceptos
    ? e.conceptos.map((c) => ({ ...c, codigos: c.codigos ?? '' }))
    : e.keywords?.trim()
      ? [conceptoMigrado('Keywords anteriores', e.keywords)]
      : [];
  if (e.codigosOnu?.trim())
    conceptos.push(conceptoMigrado('Códigos ONU anteriores', '', e.codigosOnu));
  return {
    id: e.id,
    nombre: e.nombre,
    rut: e.rut ?? '',
    descripcion: e.descripcion ?? '',
    experienciaAnios: e.experienciaAnios ?? 0,
    montoMaximo: e.montoMaximo ?? 0,
    rubro: e.rubro ?? 'otro',
    conceptos,
    exclusiones: e.exclusiones ?? '',
    color: e.color ?? EMPRESA_COLORES[0],
  };
}

const delTesauro = (...nombres: string[]): Concepto[] =>
  nombres.map((n) => {
    const concepto = conceptoDelTesauro(n);
    if (!concepto) throw new Error(`Concepto inexistente en el tesauro: ${n}`);
    return concepto;
  });

const CULTURA = [
  'Producción audiovisual',
  'Fotografía',
  'Equipamiento audiovisual',
  'Sonido',
  'Transmisión y streaming',
  'Difusión y comunicaciones',
  'Patrimonio y cultura',
  'Eventos y espectáculos',
  'Talleres audiovisuales',
  'Instrumentos musicales',
];
const EXCLUSIONES_OUTRO =
  'videovigilancia, cámaras de seguridad, CCTV, papel fotográfico, tóner, cartucho, pantalla facial';

/**
 * Perfiles iniciales. OUTRO Amplio = OUTRO Cultura + salud + laboratorio/SAG. Ferretería,
 * construcción, EPP y agrícola van solo a BRAUER: los grupos del tesauro son disjuntos.
 */
export const EMPRESAS_INICIALES: readonly Empresa[] = [
  {
    id: 'outro',
    nombre: 'OUTRO · Cultura',
    rut: '76.146.139-7',
    experienciaAnios: 7,
    montoMaximo: 80_000_000,
    color: '#185FA5',
    rubro: 'comunicaciones',
    conceptos: delTesauro(...CULTURA),
    exclusiones: EXCLUSIONES_OUTRO,
    descripcion: 'Productora audiovisual: video, fotografía, sonido y equipamiento audiovisual.',
  },
  {
    id: 'outro-amplio',
    nombre: 'OUTRO · Amplio',
    rut: '76.146.139-7',
    experienciaAnios: 7,
    montoMaximo: 80_000_000,
    color: '#085041',
    rubro: 'servicios',
    conceptos: delTesauro(...CULTURA, 'Insumos médicos', 'Laboratorio y SAG'),
    exclusiones: EXCLUSIONES_OUTRO,
    descripcion: 'OUTRO completo: audiovisual y cultura, insumos médicos, laboratorio y SAG.',
  },
  {
    id: 'brauer',
    nombre: 'BRAUER SpA',
    rut: '76.731.190-7',
    experienciaAnios: 5,
    montoMaximo: 50_000_000,
    color: '#5046AD',
    rubro: 'industrial',
    conceptos: delTesauro(
      'Ferretería',
      'Materiales de construcción',
      'EPP y ropa de trabajo',
      'Material eléctrico',
      'Químicos y aseo',
      'Insumos agrícolas',
      'Riego e invernadero',
      'Maquinaria agrícola',
    ),
    exclusiones: 'obra civil, ejecución de obra, áreas verdes, poda, alimentación, colación',
    descripcion: 'Ferretería, construcción, EPP, material eléctrico, aseo e insumos agrícolas.',
  },
];
