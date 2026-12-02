export interface Empresa {
  readonly id: string;
  readonly nombre: string;
  readonly rut: string;
  readonly descripcion: string;
  readonly experienciaAnios: number;
  readonly montoMaximo: number;
  readonly rubro: string;
  readonly subrubros: readonly string[];
  /** Separadas por coma o salto de línea. */
  readonly keywords: string;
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

/** Convierte el texto de keywords en una lista normalizada (minúsculas, sin vacíos). */
export function listarKeywords(empresa: Pick<Empresa, 'keywords'> | null | undefined): string[] {
  return (empresa?.keywords ?? '')
    .split(/[\n,]/)
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
}

export const EMPRESAS_INICIALES: readonly Empresa[] = [
  {
    id: 'outro',
    nombre: 'OUTRO S.A.C.',
    rut: '76.146.139-7',
    experienciaAnios: 7,
    montoMaximo: 80_000_000,
    color: '#185FA5',
    rubro: 'comunicaciones',
    subrubros: ['audiovisual', 'eventos', 'capacitacion', 'agri', 'salud'],
    keywords:
      'video institucional,producción audiovisual,eventos culturales,difusión,spot,fotografía,capacitación,SAG,MINSAL,producción contenidos,comunicación,radio,televisión,registro,concierto,recital',
    descripcion:
      'Productora audiovisual y de eventos. También trabaja con SAG (agrícola) y sector salud.',
  },
  {
    id: 'brauer',
    nombre: 'BRAUER SpA',
    rut: '76.731.190-7',
    experienciaAnios: 5,
    montoMaximo: 50_000_000,
    color: '#5046AD',
    rubro: 'industrial',
    subrubros: ['insumos', 'equipamiento', 'ferreteria'],
    keywords:
      'insumos industriales,equipamiento industrial,materiales,herramientas,suministros,repuestos,implementos,ferretería,EPP,protección personal',
    descripcion: 'Venta de insumos industriales, equipamiento y suministros.',
  },
];
