import { tarjetaDe } from './categorias';
import type { Estado, Urgencia } from '../services/api';
import type { Caso } from '../services/storage';

/** Cuando el trabajador no sabe qué caso es: lo clasifica el validador en CECOM. */
export const SIN_CLASIFICAR: Caso = { tipo: 'Por definir', subtipo: 'Por definir' };
export const esSinClasificar = (c: Caso) => c.subtipo === SIN_CLASIFICAR.subtipo;

/** La única área que clasifica con tipo y subtipo; las demás eligen solo la urgencia. */
export const AREA_CON_TIPOS = 'Serenazgo';

export const URGENCIAS: { key: Urgencia; texto: string; ayuda: string }[] = [
  { key: 'emergencia', texto: 'Emergencia', ayuda: 'Hay riesgo: necesita atención inmediata' },
  { key: 'incidente', texto: 'Urgente', ayuda: 'Debe atenderse hoy' },
  { key: 'otros', texto: 'Normal', ayuda: 'Puede programarse' },
];

export const ESTADOS: Record<Estado, { texto: string; claro: string; oscuro: string }> = {
  RECIBIDO: { texto: 'Por validar', claro: '#B45309', oscuro: '#FCD34D' },
  EN_ATENCION: { texto: 'En atención', claro: '#1D4ED8', oscuro: '#93C5FD' },
  ATENDIDO: { texto: 'Atendido', claro: '#15803D', oscuro: '#4ADE80' },
  CERRADO: { texto: 'Descartado', claro: '#4B5563', oscuro: '#9CA3AF' },
};

/** El catálogo viene en mayúsculas: "RUIDOS  MOLESTOS" → "Ruidos molestos". */
export const legible = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Nombre corto si el caso tiene tarjeta; si no, el del catálogo. */
export const nombreCaso = (subtipo: string) =>
  subtipo === SIN_CLASIFICAR.subtipo ? 'Registro' : tarjetaDe(subtipo)?.subtema.titulo ?? legible(subtipo);
