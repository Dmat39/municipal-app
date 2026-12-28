// Categorías y tarjetas de la pantalla de inicio: las mismas que ve el vecino.
// Los casos sin tarjeta se encuentran con el buscador del catálogo oficial.
//
// Selección hecha a partir del catálogo de tipos/subtipos de casos de Serenazgo:
// se eligieron los más frecuentes y los más graves que un vecino reportaría,
// con nombres cortos para que se encuentren rápido. Cada subtema guarda el
// `tipo` y `subtipo` oficial con el que se registrará el caso.

import type { Urgencia } from '../services/api';

export type CategoriaKey = Urgencia;

export interface Subtema {
  key: string;
  titulo: string;   // nombre corto que ve el vecino
  icono: string;    // nombre de MaterialCommunityIcons
  tipo: string;     // tipo de caso oficial
  subtipo: string;  // subtipo de caso oficial
}

export interface Categoria {
  key: CategoriaKey;
  titulo: string;
  icono: string;   // nombre de MaterialCommunityIcons
  subtemas: Subtema[];
}

// Tipos oficiales (texto exacto del catálogo)
const T = {
  // OJO: según el catálogo este nombre lleva doble espacio. Confirmar con el backend dónde va exactamente.
  PATRIMONIO: 'PRESUNTAS ACTIVIDADES CONTRA EL  PATRIMONIO',
  VIDA_SALUD: 'PRESUNTAS ACTIVIDADES CONTRA LA VIDA EL CUERPO Y LA SALUD',
  TRANSITO: 'PRESUNTOS ACCIDENTES E INFRACCIONES AL TRÁNSITO Y TRANSPORTE',
  DESASTRES: 'DESASTRES',
  AYUDA: 'AYUDA, AUXILIO Y RESCATE DE PERSONAS',
  BUENAS_COSTUMBRES: 'PRESUNTAS ACTIVIDADES CONTRA LAS BUENAS COSTUMBRES',
  ORDENANZAS: 'PRESUNTAS INFRACCIONES A LAS ORDENANZAS Y LICENCIAS MUNICIPALES',
  TRANQUILIDAD_ORDEN: 'PRESUNTAS ACTIVIDADES DE PERSONAS QUE AFECTAN TRANQUILIDAD Y EL ORDEN',
  CONTRA_PERSONA: 'PRESUNTAS ACTIVIDADES CONTRA LA PERSONA',
  SEG_PUBLICA: 'PRESUNTAS ACTIVIDADES CONTRA LA SEG. PÚBLICA',
  ESPACIOS: 'ESPACIOS PÚBLICOS EN RIESGO',
  INFRAESTRUCTURA: 'INFRAESTRUCTURA Y SERVICIOS ESENCIALES AFECTADOS',
};

export const CATEGORIAS: Categoria[] = [
  {
    // Riesgo para la vida, la integridad o los bienes: requiere respuesta inmediata
    key: 'emergencia',
    titulo: 'Emergencias',
    icono: 'alarm-light',
    subtemas: [
      {
        key: 'robo', titulo: 'Robo', icono: 'robber',
        tipo: T.PATRIMONIO,
        subtipo: 'Presunto robo a personas (celulares, mochilas, carteras, billeteras, relojes, joyas y otros)',
      },
      {
        key: 'agresion', titulo: 'Agresión con heridos', icono: 'account-injury',
        tipo: T.VIDA_SALUD,
        subtipo: 'Presuntas lesiones leves y graves',
      },
      {
        key: 'accidente', titulo: 'Accidente de tránsito', icono: 'car-emergency',
        tipo: T.TRANSITO,
        subtipo: 'Presunto choque',
      },
      {
        key: 'incendio', titulo: 'Incendio', icono: 'fire',
        tipo: T.DESASTRES,
        subtipo: 'Incendios',
      },
      {
        key: 'rescate', titulo: 'Rescate de personas', icono: 'ambulance',
        tipo: T.AYUDA,
        subtipo: 'Rescate y auxilio de personas',
      },
      {
        key: 'desaparecida', titulo: 'Persona desaparecida', icono: 'account-search',
        tipo: T.AYUDA,
        subtipo: 'Personas extraviadas, desaparecidas y desorientadas',
      },
    ],
  },
  {
    // Alteran la tranquilidad o el orden; necesitan atención pero no hay riesgo inmediato
    key: 'incidente',
    titulo: 'Urgencias',
    icono: 'alert',
    subtemas: [
      {
        key: 'alcohol-drogas', titulo: 'Consumo de alcohol o drogas', icono: 'liquor',
        tipo: T.BUENAS_COSTUMBRES,
        subtipo: 'Presunto consumo de alcohol o drogas perturbando la tranquilidad o seguridad de las personas o suministrarlo a menores de edad',
      },
      {
        key: 'ruidos', titulo: 'Ruidos molestos', icono: 'volume-high',
        tipo: T.ORDENANZAS,
        subtipo: 'Ruidos molestos',
      },
      {
        key: 'sospechoso', titulo: 'Persona sospechosa', icono: 'incognito',
        tipo: T.TRANQUILIDAD_ORDEN,
        subtipo: 'Presuntas personas en actitud sospechosa',
      },
      {
        key: 'pelea', titulo: 'Pelea callejera', icono: 'boxing-glove',
        tipo: T.CONTRA_PERSONA,
        subtipo: 'Presuntas peleas callejeras con lesiones muy leves o sin lesiones',
      },
      {
        key: 'animal-agresivo', titulo: 'Animal agresivo', icono: 'dog-side',
        tipo: T.CONTRA_PERSONA,
        subtipo: 'Presunta mordedura canina, patada de caballo o lesión de animal doméstico',
      },
      {
        key: 'poste-caido', titulo: 'Poste, cable o árbol caído', icono: 'transmission-tower',
        tipo: T.INFRAESTRUCTURA,
        subtipo: 'Caída de postes, cables, árboles u otros',
      },
    ],
  },
  {
    // Problemas del espacio público y servicios municipales
    key: 'otros',
    titulo: 'Otros reportes',
    icono: 'dots-horizontal-circle',
    subtemas: [
      {
        key: 'comercio-ambulatorio', titulo: 'Comercio ambulatorio', icono: 'cart-variant',
        tipo: T.ORDENANZAS,
        subtipo: 'Comercio en vía pública no autorizado',
      },
      {
        key: 'obstruccion', titulo: 'Vereda o pista obstruida', icono: 'traffic-cone',
        tipo: T.ORDENANZAS,
        subtipo: 'Obstrucción de calzada, vereda y otros, sin indicar vía alterna / sin señalización / sin medidas de seguridad (construcciones o reparaciones)',
      },
      {
        key: 'mal-estacionado', titulo: 'Vehículo mal estacionado', icono: 'parking',
        tipo: T.TRANSITO,
        subtipo: 'Vehículos estacionados en zona prohibida',
      },
      {
        key: 'basura', titulo: 'Basura o quema de basura', icono: 'trash-can',
        tipo: T.SEG_PUBLICA,
        subtipo: 'Arrojo de basura o quemarla causando molestias',
      },
      {
        key: 'aniego', titulo: 'Aniego o desagüe', icono: 'pipe-leak',
        tipo: T.INFRAESTRUCTURA,
        subtipo: 'Aniegos y/o problemas de desagüe',
      },
      {
        key: 'sin-iluminacion', titulo: 'Parque o calle sin luz', icono: 'lightbulb-off-outline',
        tipo: T.ESPACIOS,
        subtipo: 'Parques y calles sin iluminación o deficiente',
      },
      {
        key: 'apoyo-vecino', titulo: 'Apoyo al vecino', icono: 'hand-heart',
        tipo: T.AYUDA,
        subtipo: 'Apoyo al vecino',
      },
      {
        // Sin tipo oficial: lo define el validador en CECOM
        key: 'otro', titulo: 'Otro / No estoy seguro', icono: 'help-circle-outline',
        tipo: 'Por definir',
        subtipo: 'Por definir',
      },
    ],
  },
];

const clave = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
export const mismoCaso = (a: string, b: string) => clave(a) === clave(b);

/** Tarjeta que corresponde a un caso del catálogo oficial, si tiene una. */
export function tarjetaDe(subtipo: string): { categoria: Categoria; subtema: Subtema } | null {
  for (const categoria of CATEGORIAS) {
    const subtema = categoria.subtemas.find((s) => mismoCaso(s.subtipo, subtipo));
    if (subtema) return { categoria, subtema };
  }
  return null;
}


// ── Colores por categoría ────────────────────────────────────────────────────
// Emergencias en rojo, Urgencias en ámbar y Otros reportes en el verde de la app.

const BASE_COLOR: Record<CategoriaKey, {
  rgb: string;      // "r,g,b" del tono principal (para transparencias)
  solido: string;   // fondo de la pastilla seleccionada (texto blanco encima)
  icono: string;    // ícono en modo claro
  iconoOscuro: string; // ícono en modo oscuro
  fondoClaro: string;  // fondo de la ilustración en modo claro
}> = {
  emergencia: { rgb: '220,38,38', solido: '#DC2626', icono: '#B91C1C', iconoOscuro: '#F87171', fondoClaro: '#FDF2F2' },
  incidente:  { rgb: '217,119,6', solido: '#D97706', icono: '#B45309', iconoOscuro: '#FBBF24', fondoClaro: '#FEF7EC' },
  otros:      { rgb: '22,163,74', solido: '#16A34A', icono: '#15803D', iconoOscuro: '#4ADE80', fondoClaro: '#F0F7F2' },
};

export function colorCategoria(key: CategoriaKey, oscuro: boolean) {
  const b = BASE_COLOR[key];
  const a = (o: number) => `rgba(${b.rgb},${o})`;
  return {
    solido: b.solido,
    icono: oscuro ? b.iconoOscuro : b.icono,
    bordeTarjeta: oscuro ? a(0.22) : a(0.2),
    fondoIlustracion: oscuro ? a(0.08) : b.fondoClaro,
    aro: oscuro ? a(0.09) : a(0.07),
    circulo: oscuro ? a(0.16) : '#FFFFFF',
    bordeCirculo: oscuro ? a(0.25) : a(0.14),
    tinte: oscuro ? a(0.16) : a(0.1), // fondo suave para íconos pequeños
  };
}
