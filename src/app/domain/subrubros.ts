export type TonoSubrubro = 'blue' | 'amber' | 'agri' | 'salud' | 'industrial';

export interface Subrubro {
  readonly id: string;
  readonly label: string;
  readonly tono: TonoSubrubro;
  readonly keywords: readonly string[];
}

function sr(id: string, label: string, tono: TonoSubrubro, kw: string): Subrubro {
  return { id, label, tono, keywords: kw.split(',').map((k) => k.trim().toLowerCase()) };
}

/** Catálogo de subrubros: identifica de qué trata una licitación por palabras clave. */
export class SubrubroCatalogo {
  static readonly todos: readonly Subrubro[] = [
    sr(
      'audiovisual',
      'Audiovisual',
      'blue',
      'video,audiovisual,producción,cine,fotografía,spot,difusión,transmisión',
    ),
    sr(
      'eventos',
      'Eventos',
      'amber',
      'evento,actividad,concierto,recital,cultural,recreacional,artístico',
    ),
    sr(
      'capacitacion',
      'Capacitación',
      'blue',
      'capacitación,formación,taller,curso,charla,entrenamiento,aprendizaje',
    ),
    sr(
      'comunicacion',
      'Comunicación',
      'blue',
      'comunicación,publicidad,prensa,marketing,campaña,difusión,medios',
    ),
    sr(
      'agri',
      'Agrícola / SAG',
      'agri',
      'SAG,agrícola,forestal,fitosanitario,semilla,riego,campo,pecuario,ganadero,silvo',
    ),
    sr(
      'salud',
      'Salud / MINSAL',
      'salud',
      'salud,médico,hospital,clínica,equipamiento médico,MINSAL,sanitario,farmacéutico,insumo médico',
    ),
    sr('insumos', 'Insumos', 'industrial', 'insumo,material,suministro,consumible,reactivo'),
    sr(
      'equipamiento',
      'Equipamiento',
      'industrial',
      'equipamiento,máquina,equipo,implemento,herramienta',
    ),
    sr(
      'ferreteria',
      'Ferretería/EPP',
      'industrial',
      'ferretería,herramienta,EPP,protección personal,seguridad industrial,repuesto',
    ),
    sr(
      'ti',
      'TI / Software',
      'blue',
      'software,sistema,TI,tecnología,informática,digital,plataforma,aplicación,red,hardware',
    ),
    sr(
      'consultoria',
      'Consultoría',
      'blue',
      'consultoría,asesoría,estudio,diagnóstico,levantamiento,análisis',
    ),
    sr(
      'construccion',
      'Construcción',
      'amber',
      'construcción,obras,infraestructura,edificación,remodelación,mantención',
    ),
    sr('educacion', 'Educación', 'blue', 'educación,aprendizaje,escolar,docente,pedagógico'),
    sr(
      'logistica',
      'Logística',
      'amber',
      'transporte,logística,distribución,despacho,mensajería,flete',
    ),
    sr('aseo', 'Aseo/Mantención', 'blue', 'aseo,limpieza,mantención,higiene,jardinería,seguridad'),
  ];

  static porId(id: string): Subrubro | undefined {
    return SubrubroCatalogo.todos.find((s) => s.id === id);
  }

  /** ¿El texto (ya en minúsculas) contiene alguna keyword del subrubro? */
  static coincide(id: string, textoMinusculas: string): boolean {
    return SubrubroCatalogo.porId(id)?.keywords.some((k) => textoMinusculas.includes(k)) ?? false;
  }
}
