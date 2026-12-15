import { Concepto } from './mapa-busqueda';

/**
 * Tesauro base: conceptos listos para agregar al mapa de una empresa y luego editar.
 * Los términos imitan cómo escriben los compradores en Mercado Público. Se evitan palabras
 * sueltas ambiguas, revisadas contra 168 mil órdenes de compra reales (nov. 2025):
 * "pantalla" (pantalla facial), "cámara" (de frío, de seguridad), "iluminación" (alumbrado),
 * "monitor" (de signos vitales), "cápsula" (medicamentos), "animación" (animadores de fiestas),
 * "archivo" (cajas de archivo), "museo" (paseos escolares), "taller" y "curso" (de todo).
 */
export interface GrupoTesauro {
  readonly nombre: string;
  readonly conceptos: readonly Concepto[];
}

const c = (nombre: string, prioridad: Concepto['prioridad'], terminos: string): Concepto => ({
  nombre,
  prioridad,
  terminos,
});

export const TESAURO: readonly GrupoTesauro[] = [
  {
    nombre: 'Audiovisual y cultura',
    conceptos: [
      c(
        'Producción audiovisual',
        'alta',
        'producción audiovisual, material audiovisual, contenido audiovisual, registro audiovisual, video, cápsula audiovisual, cápsula de video, cápsula informativa, cápsula educativa, spot, documental, cortometraje, filmación, grabación de video, edición de video, postproducción, animación digital, animación 2d, animación 3d, video animado, video institucional, video promocional',
      ),
      c(
        'Fotografía',
        'alta',
        'fotografía, registro fotográfico, sesión fotográfica, fotógrafo, fotografía aérea, dron, banco de imágenes',
      ),
      c(
        'Equipamiento audiovisual',
        'alta',
        'equipo audiovisual, equipamiento audiovisual, proyector, data show, pantalla interactiva, pantalla led, pantalla de proyección, telón, televisor, smart tv, parlante, amplificador, micrófono, cámara fotográfica, cámara de video, videocámara, trípode, consola de audio, mezclador de audio',
      ),
      c(
        'Sonido',
        'alta',
        'sonido, audio, grabación de audio, sonorización, amplificación, mezcla de audio, podcast, locución, jingle, cuña radial',
      ),
      c(
        'Transmisión y streaming',
        'media',
        'streaming, transmisión en vivo, transmisión online, webinar, transmisión audiovisual',
      ),
      c(
        'Difusión y comunicaciones',
        'media',
        'difusión, campaña comunicacional, campaña de difusión, publicidad, plan de medios, redes sociales, diseño gráfico, material gráfico, comunicación estratégica',
      ),
      c(
        'Patrimonio y cultura',
        'media',
        'actividad cultural, patrimonio cultural, patrimonio inmaterial, mediación cultural, museografía, montaje museográfico, exposición fotográfica, exposición itinerante, archivo audiovisual, archivo fotográfico, archivo histórico, puesta en valor',
      ),
      c(
        'Eventos y espectáculos',
        'baja',
        'producción de eventos, producción técnica, concierto, espectáculo, festival, obra teatral, teatro, presentación artística, artista, escenario, iluminación escénica',
      ),
      c(
        'Talleres audiovisuales',
        'baja',
        'taller audiovisual, taller de fotografía, taller de video, taller de cine, taller de sonido, capacitación audiovisual',
      ),
    ],
  },
  {
    nombre: 'Salud y laboratorio',
    conceptos: [
      c(
        'Insumos médicos',
        'media',
        'insumos médicos, insumos clínicos, material quirúrgico, instrumental quirúrgico, curaciones, apósito, gasa, jeringa, guantes de procedimiento, guantes quirúrgicos, vestuario clínico, mascarilla',
      ),
      c(
        'Laboratorio y SAG',
        'media',
        'servicio agrícola y ganadero, material de laboratorio, control de plagas, trampas',
      ),
    ],
  },
  {
    nombre: 'Ferretería y construcción',
    conceptos: [
      c(
        'Ferretería',
        'alta',
        'ferretería, artículos de ferretería, herramientas, herramienta eléctrica, tornillos, pernos, candado, cerradura, pintura, brocha, silicona',
      ),
      c(
        'Materiales de construcción',
        'alta',
        'materiales de construcción, madera, terciado, pino dimensionado, cemento, fierro, zinc, perfil metálico, OSB, yeso cartón, cerámica',
      ),
      c(
        'EPP y ropa de trabajo',
        'alta',
        'EPP, elementos de protección personal, guantes de seguridad, zapatos de seguridad, casco de seguridad, lentes de seguridad, chaleco reflectante, ropa de trabajo, overol, protector auditivo',
      ),
      c(
        'Material eléctrico',
        'media',
        'material eléctrico, cable eléctrico, enchufe, interruptor, ampolleta, tablero eléctrico, extensión eléctrica',
      ),
      c(
        'Químicos y aseo',
        'media',
        'cloro, alguicida, floculante, insumos de aseo, artículos de aseo, detergente, desinfectante',
      ),
    ],
  },
  {
    nombre: 'Agrícola',
    conceptos: [
      c(
        'Insumos agrícolas',
        'alta',
        'insumos agrícolas, semillas, almácigos, plantas ornamentales, plantas nativas, árboles nativos, fertilizante, abono, sustrato, tierra de hoja',
      ),
      c(
        'Riego e invernadero',
        'media',
        'riego, manguera, cinta de riego, aspersor, gotero, malla raschel, invernadero',
      ),
      c(
        'Maquinaria agrícola',
        'media',
        'desbrozadora, motosierra, motobomba, motocultivador, generador',
      ),
    ],
  },
];

export function conceptoDelTesauro(nombre: string): Concepto | undefined {
  return TESAURO.flatMap((g) => g.conceptos).find((x) => x.nombre === nombre);
}
