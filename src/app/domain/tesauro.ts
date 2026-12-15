import { Concepto } from './mapa-busqueda';

/**
 * Tesauro base: conceptos listos para agregar al mapa de una empresa y luego editar.
 * Los términos imitan cómo escriben los compradores en Mercado Público. Se evitan palabras
 * sueltas ambiguas, revisadas contra 168 mil órdenes de compra reales (nov. 2025):
 * "pantalla" (pantalla facial), "cámara" (de frío, de seguridad), "iluminación" (alumbrado),
 * "monitor" (de signos vitales), "cápsula" (medicamentos), "animación" (animadores de fiestas),
 * "archivo" (cajas de archivo), "museo" (paseos escolares), "taller" y "curso" (de todo).
 *
 * Cada concepto trae además prefijos de código ONU (UNSPSC), elegidos con los códigos que usaron
 * los compradores en 5 millones de líneas de órdenes de compra (nov. 2025 – oct. 2026). Los
 * grupos son disjuntos entre sí: ningún prefijo de un grupo cubre un código de otro grupo
 * (lo verifica tesauro.spec.ts), para que cada empresa reciba solo lo suyo.
 */
export interface GrupoTesauro {
  readonly nombre: string;
  readonly conceptos: readonly Concepto[];
}

const c = (
  nombre: string,
  prioridad: Concepto['prioridad'],
  terminos: string,
  codigos: readonly string[],
): Concepto => ({ nombre, prioridad, terminos, codigos: codigos.join(', ') });

/** Iluminación de interiores (391115) sin los sistemas de iluminación de escenario (39111504). */
const ILUMINACION_INTERIOR = [
  '39111501',
  '39111503',
  '39111505',
  '39111506',
  '39111507',
  '39111508',
  '39111509',
  '39111510',
  '39111512',
  '39111513',
  '39111514',
  '39111515',
  '39111516',
  '39111517',
  '39111518',
  '39111519',
  '39111520',
  '39111521',
];

/** Instrumentos de medida (4111) sin analizadores ni reactivos clínicos (411158, 411160–62). */
const INSTRUMENTOS_DE_MEDIDA = [
  '411115',
  '411116',
  '411117',
  '411118',
  '411119',
  '411121',
  '411122',
  '411123',
  '411124',
  '411125',
  '411126',
  '411127',
  '411128',
  '411129',
  '411130',
  '411131',
  '411133',
  '411134',
  '411136',
  '411137',
  '411138',
  '411139',
  '411140',
  '411141',
  '411142',
  '411143',
  '411144',
  '411145',
  '411146',
  '411147',
  '411148',
  '411152',
  '411153',
  '411154',
  '411155',
  '411156',
  '411157',
  '411164',
  '411165',
];

export const TESAURO: readonly GrupoTesauro[] = [
  {
    nombre: 'Audiovisual y cultura',
    conceptos: [
      c(
        'Producción audiovisual',
        'alta',
        'producción audiovisual, material audiovisual, contenido audiovisual, registro audiovisual, video, cápsula audiovisual, cápsula de video, cápsula informativa, cápsula educativa, spot, documental, cortometraje, filmación, grabación de video, edición de video, postproducción, animación digital, animación 2d, animación 3d, video animado, video institucional, video promocional, servicio audiovisual, servicios audiovisuales, teleprompter',
        [
          '80161507', // Servicios audiovisuales
          '82131602', // Cinematografía
          '82131603', // Producción de video
          '86141702', // Tecnología audiovisual (cápsulas, arriendo de pantallas, micrófonos)
          '901316', // Películas y videos
        ],
      ),
      c(
        'Fotografía',
        'alta',
        'fotografía, registro fotográfico, sesión fotográfica, fotógrafo, fotografía aérea, dron, banco de imágenes',
        [
          '82131601', // Fotografía aérea
          '82131604', // Estudio fotográfico
          '821315', // Procesamiento de películas
          '60121006', // Fotografías
          '451217', // Equipo de elaboración fotográfica
          '4513', // Medios fotográficos y de grabación
          '4514', // Suministros fotográficos
        ],
      ),
      c(
        'Equipamiento audiovisual',
        'alta',
        'equipo audiovisual, equipamiento audiovisual, proyector, data show, pantalla interactiva, pantalla led, pantalla de proyección, telón, televisor, smart tv, parlante, amplificador, micrófono, cámara fotográfica, cámara de video, videocámara, trípode, consola de audio, mezclador de audio, monitor touch, pantalla táctil, soporte de televisor, atril',
        [
          '451115', // Atriles y accesorios
          '451116', // Proyectores y pantallas de proyección
          '451118', // Soportes de TV, control de medios, editores de video
          '451119', // Teleconferencia
          '451215', // Cámaras
          '451216', // Accesorios de cámara (trípodes, lentes, flashes)
          '432119', // Monitores y pantallas (incluye táctiles e interactivas)
          '432120', // Accesorios de pantallas
          '52161505', // Televisores
          '52161510', // Equipos de música
          '52161511', // Radios
          '52161516', // Reproductores DVD
          '52161525', // Controles remotos
          '52161535', // Grabadoras digitales
          '52161542', // Pantallas de plasma
          '521616', // Accesorios de equipos audiovisuales
        ],
      ),
      c(
        'Sonido',
        'alta',
        'sonido, audio, grabación de audio, sonorización, amplificación, mezcla de audio, podcast, locución, jingle, cuña radial, megafonía, amplificación de sonido',
        [
          '451117', // Consolas de mezcla, cajas de conexión, megafonía
          '52161512', // Parlantes
          '52161514', // Audífonos
          '52161520', // Micrófonos
          '52161533', // Megáfonos
          '83111904', // Estudios o equipos radiales
        ],
      ),
      c(
        'Transmisión y streaming',
        'media',
        'streaming, transmisión en vivo, transmisión online, webinar, transmisión audiovisual, transmisión por internet, radio online',
        [
          '43223207', // Sistemas de transmisión por secuencias (streaming)
          '83121701', // Servicios relacionados con la televisión
          '83121702', // Servicios relacionados con la radio
          '83111901', // Administración de radioemisoras
        ],
      ),
      c(
        'Difusión y comunicaciones',
        'media',
        'difusión, campaña comunicacional, campaña de difusión, publicidad, plan de medios, redes sociales, diseño gráfico, material gráfico, comunicación estratégica, comunicados de prensa, boletín informativo, aviso radial, frase radial, pendón, gigantografía',
        [
          '821015', // Publicidad impresa (pendones, letreros, folletos)
          '821016', // Publicidad en radio, TV, internet
          '821018', // Campañas publicitarias
          '821019', // Avisos en medios
          '821117', // Escritura creativa
          '821118', // Servicios editoriales
          '821119', // Comunicados de prensa, boletines
          '821415', // Diseño gráfico
          '80141601', // Promoción
          '80141602', // Relaciones públicas
          '80141612', // Campañas publicitarias o de marketing
          '82121503', // Impresión digital
          '82121505', // Impresión promocional o publicitaria
        ],
      ),
      c(
        'Patrimonio y cultura',
        'media',
        'actividad cultural, patrimonio cultural, patrimonio inmaterial, mediación cultural, museografía, montaje museográfico, exposición fotográfica, exposición itinerante, archivo audiovisual, archivo fotográfico, archivo histórico, puesta en valor, gestión cultural, extensión cultural',
        [
          '931417', // Cultura (eventos culturales, arte, promoción, museos, preservación)
          '821416', // Montaje de exposiciones y enmarcado
          '90151501', // Museos
          '90151502', // Lugares históricos o culturales
          '90151603', // Exposiciones de arte
        ],
      ),
      c(
        'Eventos y espectáculos',
        'baja',
        'producción de eventos, producción técnica, concierto, espectáculo, festival, obra teatral, teatro, presentación artística, artista, escenario, iluminación escénica',
        [
          '80141607', // Producción de eventos
          '80141609', // Auspicios y patrocinios
          '801419', // Ferias y exposiciones
          '901315', // Teatro, conciertos, danza
          '901516', // Productoras y espectáculos
          '901518', // Carnavales, ferias, stands
          '821516', // Circenses
          '821517', // Cantantes, músicos, actores
          '39111504', // Sistemas de iluminación de escenario
        ],
      ),
      c(
        'Talleres audiovisuales',
        'baja',
        'taller audiovisual, taller de fotografía, taller de video, taller de cine, taller de sonido, capacitación audiovisual',
        // Sin código propio: los compradores usan códigos genéricos de capacitación.
        [],
      ),
      c(
        'Instrumentos musicales',
        'baja',
        'instrumentos musicales, instrumento musical, guitarra, teclado musical, batería musical, percusión, instrumentos andinos, zampoña, charango',
        ['6013'],
      ),
    ],
  },
  {
    nombre: 'Salud y laboratorio',
    conceptos: [
      c(
        'Insumos médicos',
        'media',
        'insumos médicos, insumos clínicos, material quirúrgico, instrumental quirúrgico, curaciones, apósito, gasa, jeringa, guantes de procedimiento, guantes quirúrgicos, guantes de nitrilo, vestuario clínico, mascarilla quirúrgica, pechera clínica, bata clínica, gorro clínico, cubre calzado clínico, esterilización, botiquín',
        [
          '4213', // Vestuario clínico y guantes médicos
          '4214', // Suministros clínicos (jeringas, agujas)
          '4217', // Urgencias y atención en terreno
          '4218', // Exámenes y control de pacientes
          '4222', // Vía intravenosa y arterial
          '4227', // Resucitación, anestesia y respiratorios
          '4228', // Esterilización
          '4229', // Productos quirúrgicos
          '4230', // Formación en medicina
          '4231', // Cuidado de heridas
        ],
      ),
      c(
        'Laboratorio y SAG',
        'media',
        'servicio agrícola y ganadero, material de laboratorio, insumos de laboratorio, artículos de laboratorio, control de plagas, trampas para insectos, trampas de monitoreo, tubos de ensayo, placas petri, portaobjetos, pipetas, instrumental de laboratorio, termómetro, balanza, insumos veterinarios',
        [
          '4110', // Equipos e insumos de laboratorio
          '4112', // Suministros de laboratorio
          ...INSTRUMENTOS_DE_MEDIDA,
          '4212', // Veterinaria
          '101917', // Trampas y dispositivos de control de plagas
        ],
      ),
    ],
  },
  {
    nombre: 'Ferretería y construcción',
    conceptos: [
      c(
        'Ferretería',
        'alta',
        'ferretería, artículos de ferretería, herramientas, herramienta eléctrica, tornillos, pernos, candado, cerradura, pintura, brocha, silicona, herramientas manuales',
        [
          '2711', // Herramientas manuales
          '2712', // Maquinaria hidráulica
          '2713', // Maquinaria neumática
          '2317', // Maquinaria y suministros para talleres
          '3115', // Cuerdas, cadenas, cables y correas
          '3116', // Artículos de ferretería
          '3119', // Abrasivos
          '3120', // Cintas adhesivas y selladores
          '3121', // Pinturas y accesorios
        ],
      ),
      c(
        'Materiales de construcción',
        'alta',
        'materiales de construcción, madera, terciado, pino dimensionado, cemento, fierro, zinc, perfil metálico, OSB, yeso cartón, cerámica',
        [
          '3010', // Materiales estructurales básicos
          '3011', // Hormigón, cemento y yeso
          '3013', // Productos de construcción estructurales
          '3014', // Aislantes
          '3015', // Terminaciones exteriores
          '3016', // Terminaciones interiores
          '3017', // Puertas, ventanas y vidrios
          '3018', // Artefactos sanitarios
          '3019', // Equipo para construcción y mantenimiento
          '3123', // Planchas, barras y tubos
          '1111', // Tierra y piedra (áridos, tierra de hoja)
        ],
      ),
      c(
        'EPP y ropa de trabajo',
        'alta',
        'EPP, elementos de protección personal, guantes de seguridad, zapatos de seguridad, casco de seguridad, lentes de seguridad, chaleco reflectante, ropa de trabajo, overol, protector auditivo, respirador, extintor',
        [
          '4618', // Seguridad y protección personal
          '4619', // Protección contra incendios
          '531021', // Batas y overoles
          '531115', // Botas
          '531121', // Cubre calzado y botas de goma
        ],
      ),
      c(
        'Material eléctrico',
        'media',
        'material eléctrico, cable eléctrico, enchufe, interruptor, ampolleta, tablero eléctrico, extensión eléctrica, foco led, pilas, baterías',
        [
          '3910', // Ampolletas y lámparas
          ...ILUMINACION_INTERIOR,
          '391116', // Iluminación de interiores
          '391117', // Iluminación de emergencia
          '391118', // Accesorios para iluminación
          '391119', // Iluminación de seguridad
          '391120', // Iluminación móvil
          '3912', // Equipamiento y artículos eléctricos
          '2612', // Cables eléctricos
          '261117', // Baterías y pilas
        ],
      ),
      c(
        'Químicos y aseo',
        'media',
        'cloro, alguicida, floculante, insumos de aseo, artículos de aseo, detergente, desinfectante',
        [
          '4710', // Tratamiento de agua
          '4712', // Equipo de limpieza
          '4713', // Suministros de limpieza
        ],
      ),
    ],
  },
  {
    nombre: 'Agrícola',
    conceptos: [
      c(
        'Insumos agrícolas',
        'alta',
        'insumos agrícolas, semillas, almácigos, plantas ornamentales, plantas nativas, árboles nativos, fertilizante, abono, sustrato, tierra de hoja, insecticida, plaguicida',
        [
          '1012', // Alimento para animales
          '1013', // Casas y jaulas para animales
          '1015', // Semillas, bulbos y almácigos
          '1016', // Floricultura y silvicultura
          '1017', // Abonos y herbicidas
          '101915', // Pesticidas y repelentes
        ],
      ),
      c(
        'Riego e invernadero',
        'media',
        'riego, manguera, cinta de riego, aspersor, gotero, malla raschel, invernadero',
        [
          '211018', // Aspersores
          '211023', // Equipo para invernadero
          '4014', // Tuberías, válvulas, mangueras, gasfitería
          '4015', // Bombas
        ],
      ),
      c(
        'Maquinaria agrícola',
        'media',
        'desbrozadora, motosierra, motobomba, motocultivador, generador',
        [
          '2110', // Maquinaria agrícola, forestal y de paisaje
          '261116', // Grupos electrógenos
        ],
      ),
    ],
  },
];

export function conceptoDelTesauro(nombre: string): Concepto | undefined {
  return TESAURO.flatMap((g) => g.conceptos).find((x) => x.nombre === nombre);
}
