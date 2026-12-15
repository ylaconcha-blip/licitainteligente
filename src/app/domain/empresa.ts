import { Concepto, todosLosTerminos } from './mapa-busqueda';
import { conceptoDelTesauro } from './tesauro';

export interface Empresa {
  readonly id: string;
  readonly nombre: string;
  readonly rut: string;
  readonly descripcion: string;
  readonly experienciaAnios: number;
  readonly montoMaximo: number;
  readonly rubro: string;
  /** Mapa de búsqueda: lo que hace la empresa, por conceptos con prioridad. */
  readonly conceptos: readonly Concepto[];
  /** Términos que sacan una licitación del Top aunque calce con el mapa. */
  readonly exclusiones: string;
  /** Prefijos de códigos de producto ONU (UNSPSC) que vende la empresa, separados por coma. */
  readonly codigosOnu: string;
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

/** Prefijos ONU válidos (solo dígitos). */
export function listarCodigosOnu(empresa: Pick<Empresa, 'codigosOnu'>): string[] {
  return [
    ...new Set(
      empresa.codigosOnu
        .split(/[\s,;]+/)
        .map((c) => c.replace(/\D/g, ''))
        .filter(Boolean),
    ),
  ];
}

/** Empresa como pudo quedar guardada en versiones anteriores (keywords sueltas, subrubros). */
export type EmpresaGuardada = Partial<Empresa> &
  Pick<Empresa, 'id' | 'nombre'> & { readonly keywords?: string; readonly subrubros?: unknown };

/**
 * Completa campos agregados en versiones posteriores. Las keywords sueltas de antes pasan a
 * un concepto "Keywords anteriores" de prioridad media, para no perder nada.
 */
export function completarEmpresa(e: EmpresaGuardada): Empresa {
  const conceptos =
    e.conceptos ??
    (e.keywords?.trim()
      ? [{ nombre: 'Keywords anteriores', prioridad: 'media' as const, terminos: e.keywords }]
      : []);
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
    codigosOnu: e.codigosOnu ?? '',
    color: e.color ?? EMPRESA_COLORES[0],
  };
}

const delTesauro = (...nombres: string[]): Concepto[] =>
  nombres.map((n) => {
    const concepto = conceptoDelTesauro(n);
    if (!concepto) throw new Error(`Concepto inexistente en el tesauro: ${n}`);
    return concepto;
  });

export const EMPRESAS_INICIALES: readonly Empresa[] = [
  {
    id: 'outro',
    nombre: 'OUTRO S.A.C.',
    rut: '76.146.139-7',
    experienciaAnios: 7,
    montoMaximo: 80_000_000,
    color: '#185FA5',
    rubro: 'comunicaciones',
    conceptos: delTesauro(
      'Producción audiovisual',
      'Fotografía',
      'Equipamiento audiovisual',
      'Sonido',
      'Transmisión y streaming',
      'Difusión y comunicaciones',
      'Patrimonio y cultura',
      'Eventos y espectáculos',
    ),
    exclusiones:
      'videovigilancia, cámaras de seguridad, CCTV, papel fotográfico, tóner, cartucho, pantalla facial',
    codigosOnu: '',
    descripcion: 'Productora audiovisual: video, fotografía, sonido y equipamiento audiovisual.',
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
      'Insumos agrícolas',
      'Riego e invernadero',
      'Químicos y aseo',
    ),
    exclusiones: 'obra civil, ejecución de obra, áreas verdes, poda, alimentación, colación',
    codigosOnu: '',
    descripcion: 'Ferretería, materiales de construcción, EPP e insumos agrícolas.',
  },
];
