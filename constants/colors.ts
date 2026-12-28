// Paleta de colores institucional — Municipalidad de San Juan de Lurigancho

const Compartido = {
  // Primario: rojo urgencia / emergencia
  primario: '#C8102E',
  primarioOscuro: '#A00D25',
  primarioClaro: '#E8314E',

  // Colores del branding SJL (rombos y logo)
  sjlTeal: '#00AECC',
  sjlNaranja: '#F5A623',
  sjlVerde: '#8DC63F',
  sjlMagenta: '#E91E8C',
  sjlRojo: '#E31E24',

  // Verde institucional — botones de acción
  accion: '#16a34a',
  accionOscuro: '#15803d',
  accionSombra: 'rgba(22,163,74,0.35)',

  // Estados de alerta
  recibida: '#C8102E',
  atendida: '#FFA500',
  cerrada: '#28A745',

  // Generales
  exito: '#28A745',
  error: '#DC3545',
  advertencia: '#FFC107',
  info: '#17A2B8',

  // Botón de pánico
  panicoBorde: '#8B0000',
  panicoSombra: 'rgba(200,16,46,0.4)',
  panicoProgreso: '#FFFFFF',
};

export const LightColors = {
  ...Compartido,
  secundario: '#003876',
  secundarioClaro: '#004FA3',
  fondo: '#FFFFFF',
  fondoGris: '#F5F5F5',
  fondoTarjeta: '#FFFFFF',
  fondoTarjetaTranslucido: 'rgba(255,255,255,0.4)',
  borde: '#E0E0E0',
  bordeGlass: 'rgba(255,255,255,0.8)',
  texto: '#1A1A1A',
  textoSecundario: '#6C757D',
  textoInverso: '#FFFFFF',
  placeholder: '#ADB5BD',
  glassIconBg: 'rgba(255,255,255,0.7)',
  glassCardBg: 'rgba(255,255,255,0.9)',
};

export const DarkColors = {
  ...Compartido,
  secundario: '#93C5FD',
  secundarioClaro: '#60A5FA',
  fondo: '#020617', // Slate 950
  fondoGris: '#0F172A',
  fondoTarjeta: '#0F172A',
  fondoTarjetaTranslucido: 'rgba(15,23,42,0.8)',
  borde: '#1E293B',
  bordeGlass: 'rgba(255,255,255,0.1)', // Translúcido para glassmorphism
  texto: '#F8FAFC',
  textoSecundario: '#94A3B8',
  textoInverso: '#020617',
  placeholder: '#475569',
  glassIconBg: 'rgba(255,255,255,0.06)',
  glassCardBg: 'rgba(15,23,42,0.6)', // Fondo translúcido en modo oscuro para que el difuminado sea visible
};

export const Colors = LightColors; // Alias para compatibilidad temporal
export type ThemeColorsType = typeof LightColors;
