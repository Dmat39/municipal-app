// Paleta de colores institucional — Municipalidad de San Juan de Lurigancho:
// azul para textos y acciones, sobre blanco con los rombos de colores.

const Compartido = {
  // Magenta de la franja: detalles de marca
  primario: '#C70053',
  error: '#DC3545',
};

export const LightColors = {
  ...Compartido,
  // Botones de acción y elementos elegidos (siempre con texto blanco encima)
  accion: '#0A4C94',
  accionOscuro: '#00376F',
  secundario: '#0B2F5B',
  fondo: '#F4F6F9',
  fondoGris: '#F1F3F5',
  fondoTarjeta: '#FFFFFF',
  borde: '#DBE4EF',
  texto: '#14283F',
  textoSecundario: '#566A80',
  // Etiquetas de datos: más oscuras, para leerlas bajo el sol
  etiqueta: '#3D5066',
  peligro: '#A3162A',
  peligroSuave: '#FDECEE',
  peligroBorde: 'rgba(163,22,42,0.22)',
  placeholder: '#A8B5C4',
  acento: '#0A4C94',
  acentoSuave: '#E4EEFA',
  acentoBorde: 'rgba(10,76,148,0.2)',
};

export const DarkColors: typeof LightColors = {
  ...Compartido,
  accion: '#1F6FC4',
  accionOscuro: '#17589E',
  secundario: '#E6F0FB',
  fondo: '#07162A',
  fondoGris: '#102846',
  fondoTarjeta: '#0E2340',
  borde: '#1D3A5E',
  texto: '#F2F7FC',
  textoSecundario: '#9DB2CB',
  etiqueta: '#BCCDE0',
  peligro: '#FCA5A5',
  peligroSuave: 'rgba(220,53,69,0.16)',
  peligroBorde: 'rgba(252,165,165,0.3)',
  placeholder: '#4D6787',
  acento: '#7DB8F5',
  acentoSuave: 'rgba(125,184,245,0.14)',
  acentoBorde: 'rgba(125,184,245,0.26)',
};

export type ThemeColorsType = typeof LightColors;

/** Sombra suave de tarjetas y botones flotantes. */
export const SOMBRA = {
  shadowColor: '#0B2F5B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 2,
} as const;
