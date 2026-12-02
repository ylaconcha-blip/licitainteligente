import { MpLicitacionRaw } from '../domain/mp-raw';

/** Datos de demostración (fechas relativas a hoy) para usar la app sin ticket. */
export function crearDemoLicitaciones(
  hoy = new Date(),
): { raw: MpLicitacionRaw; diasPublicada: number }[] {
  const f = (d: number): string => {
    const x = new Date(hoy);
    x.setDate(x.getDate() + d);
    return x.toISOString();
  };
  const base = {
    CodigoEstado: '05',
    TipoConvocatoria: 1,
    TomaRazon: 0,
    ExtensionPlazo: 0,
    Adjudicacion: { NumeroOferentes: 0 },
  };
  const filas: [string, string, string, number, number, string, number?][] = [
    [
      '2345-67-LE25',
      'Producción audiovisual institucional y difusión digital',
      'Ministerio de Educación',
      12,
      18_500_000,
      'LE',
    ],
    [
      '1234-89-LE25',
      'Servicio de capacitación en tecnologías agrícolas SAG',
      'SAG Región Metropolitana',
      18,
      9_200_000,
      'LE',
    ],
    [
      '5678-12-LP25',
      'Suministro insumos industriales y equipamiento taller',
      'ENAP Refinería',
      20,
      34_000_000,
      'LP',
    ],
    [
      '9012-34-LE25',
      'Producción videos educativos e-learning MINSAL',
      'MINSAL',
      22,
      7_800_000,
      'LE',
    ],
    [
      '3456-78-LP25',
      'Materiales ferretería industrial y EPP planta',
      'Codelco Andina',
      25,
      45_000_000,
      'LP',
    ],
    [
      '7890-23-LE25',
      'Realización evento cultural y artístico regional',
      'Consejo de la Cultura Valparaíso',
      8,
      12_000_000,
      'LE',
      1,
    ],
    [
      '2468-90-LP25',
      'Adquisición insumos médicos y materiales clínica',
      'Hospital San Juan de Dios',
      28,
      28_000_000,
      'LP',
    ],
    [
      '1357-46-LE25',
      'Servicio fotografía y registro gráfico campaña comunicacional',
      'SEREMI Agricultura',
      14,
      4_800_000,
      'LE',
    ],
    [
      '8024-57-LE25',
      'Suministro herramientas y repuestos industriales',
      'Metro S.A.',
      30,
      22_000_000,
      'LE',
    ],
    [
      '6913-80-LE25',
      'Taller formación fitosanitaria manejo plagas SAG',
      'SAG Región del Maule',
      16,
      6_500_000,
      'LE',
    ],
  ];
  return filas.map(([codigo, nombre, org, dias, monto, tipo, reclamos], i) => ({
    raw: {
      ...base,
      CodigoExterno: codigo,
      Nombre: nombre,
      NombreOrganismo: org,
      FechaCierre: f(dias),
      DiasCierreLicitacion: dias,
      MontoEstimado: monto,
      Tipo: tipo,
      CantidadReclamos: reclamos ?? 0,
    },
    diasPublicada: i % 3 === 0 ? 5 : i % 4,
  }));
}
