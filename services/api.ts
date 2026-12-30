import axios, { AxiosError } from 'axios';
import { Platform } from 'react-native';
import { API_URL } from '../constants/config';
import { nombreDispositivo } from '../utils/dispositivo';
import { guardarTexto, leerTexto } from './almacen';
import { guardarDispositivo, guardarSesion, obtenerDispositivo, obtenerSesion } from './storage';

const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 60_000 });

api.interceptors.request.use(async (config) => {
  const sesion = await obtenerSesion();
  if (sesion) config.headers.Authorization = `Bearer ${sesion.token}`;
  return config;
});

/** La central entrega una sesión nueva cada día de uso, para que no venza mientras se trabaja. */
let alRenovar: (anterior: string, nuevo: string) => void = () => {};
export const escucharRenovacion = (f: typeof alRenovar) => { alRenovar = f; };
api.interceptors.response.use(async (r) => {
  const nuevo = r.headers['x-token-nuevo'];
  const sesion = nuevo ? await obtenerSesion() : null;
  if (sesion && r.config.headers.Authorization === `Bearer ${sesion.token}`) {
    await guardarSesion({ ...sesion, token: nuevo });
    alRenovar(sesion.token, nuevo);
  }
  return r;
});

/** No hubo respuesta: sin señal, señal muy débil o la central caída. */
export const sinSenal = (err: unknown) => err instanceof AxiosError && !err.response;

export function mensajeError(err: unknown): string {
  if (err instanceof AxiosError) {
    if (!err.response) return 'Sin conexión con la central. Revisa tu señal e intenta otra vez.';
    const datos = err.response.data as { mensaje?: unknown; message?: unknown } | undefined;
    const m = datos?.mensaje ?? datos?.message;
    if (typeof m === 'string') return m;
    if (Array.isArray(m)) return m.join('\n');
  }
  return 'Ocurrió un error inesperado. Intenta nuevamente.';
}

export const sesionInvalida = (err: unknown) => err instanceof AxiosError && err.response?.status === 401;

// ── Cuenta ──

export interface Trabajador {
  id: number;
  nombres: string;
  apellidos: string;
  dni: string;
  telefono: string;
  cargo?: string | null;
  area?: string | null;
}
export interface RespuestaLogin { access_token: string; passwordTemporal: boolean; usuario: Trabajador }

export const apiLogin = async (dni: string, password: string) =>
  (await api.post<RespuestaLogin>('/auth/login', {
    dni, password, app: 'municipal', dispositivo: nombreDispositivo(), dispositivoId: (await obtenerDispositivo(dni)) ?? undefined,
  })).data;

/** Ocultos, como jua•••••45@gmail.com. `cambio`: correo nuevo que pidió y todavía no se aprueba. */
export interface CorreoRegistrado { destino: string | null; cambio: { estado: 'PENDIENTE' | 'RECHAZADO'; correo: string } | null }
export const apiConsultarCorreo = async (dni: string) =>
  (await api.post<CorreoRegistrado>('/auth/personal/correo', { dni })).data;

export const apiCambiarCorreo = async (dni: string, correo: string) =>
  (await api.post<{ correo: string }>('/auth/personal/cambiar-correo', { dni, correo })).data;

export const apiEnviarCodigo = async (dni: string) =>
  (await api.post<{ destino: string; minutos: number }>('/auth/personal/enviar-codigo', { dni })).data;

export async function apiActivar(dni: string, codigo: string, password: string) {
  const { data } = await api.post<RespuestaLogin & { dispositivoId: string }>(
    '/auth/personal/activar', { dni, codigo, password, dispositivo: nombreDispositivo() });
  await guardarDispositivo(dni, data.dispositivoId);
  return data;
}

export const apiSalir = (token: string) =>
  api.post('/auth/personal/salir', {}, { headers: { Authorization: `Bearer ${token}` }, timeout: 10_000 });

/** Avisa a la central que la app sigue abierta. */
export const apiPresencia = () => api.post('/users/personal/presencia', {}, { timeout: 10_000 });

export const apiCambiarPassword = (nuevaPassword: string) => api.post('/auth/cambiar-password', { nuevaPassword });

export const apiPerfil = async () => (await api.get<Trabajador>('/users/me', { timeout: 10_000 })).data;

// ── Registros ──

export type Urgencia = 'emergencia' | 'incidente' | 'otros';
export type Estado = 'RECIBIDO' | 'EN_ATENCION' | 'ATENDIDO' | 'CERRADO';
export interface Adjunto { uri: string; name: string; type: string }

export interface NuevoRegistro {
  /** El mismo en cada reintento: así una mala señal no crea dos registros */
  envioId: string;
  categoria: Urgencia;
  tipo: string;
  subtipo: string;
  descripcion: string;
  lat: number;
  lng: number;
  direccionAprox?: string;
  ocurridoEn?: string;
  evidencias: Adjunto[];
  audio: Adjunto | null;
}

export interface Registro {
  id: number;
  categoria: Urgencia;
  tipo: string;
  subtipo: string;
  descripcion: string;
  direccionAprox: string | null;
  estado: Estado;
  createdAt: string;
  codigoIncidencia: string | null;
}

/** Con señal lenta un video tarda minutos. En pantalla no se espera tanto: pasa a pendientes y se envía desde ahí. */
export const ESPERA_PENDIENTE_MS = 5 * 60_000;

export async function apiRegistrar({ evidencias, audio, ...campos }: NuevoRegistro, timeout = 60_000): Promise<Registro> {
  const form = new FormData();
  for (const [k, v] of Object.entries(campos)) if (v !== undefined && v !== '') form.append(k, String(v));
  // En el celular FormData acepta { uri, name, type }; en web hace falta el Blob
  const adjuntar = async (campo: string, a: Adjunto) =>
    Platform.OS === 'web'
      ? form.append(campo, await (await fetch(a.uri)).blob(), a.name)
      : form.append(campo, a as unknown as Blob);
  for (const e of evidencias) await adjuntar('evidencias', e);
  if (audio) await adjuntar('audio', audio);
  return (await api.post<Registro>('/reportes', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout })).data;
}

export const REGISTROS_POR_CARGA = 30;
/** Del más nuevo al más antiguo; con `antes`, los anteriores a ese */
export const apiMisRegistros = async (antes?: number) =>
  (await api.get<Registro[]>('/reportes/my', { params: { limite: REGISTROS_POR_CARGA, antes }, timeout: 15_000 })).data;

export interface Archivo { id: number; tipo: 'FOTO' | 'VIDEO' | 'AUDIO'; url: string }
export interface RegistroDetalle extends Registro {
  lat: number;
  lng: number;
  ocurridoEn: string | null;
  updatedAt: string;
  /** Por qué la central lo cerró sin código */
  motivoCierre: string | null;
  archivos: Archivo[];
}
export async function apiMiRegistro(id: string): Promise<RegistroDetalle> {
  const { data } = await api.get<RegistroDetalle>(`/reportes/my/${encodeURIComponent(id)}`, { timeout: 15_000 });
  return { ...data, archivos: data.archivos.map((a) => ({ ...a, url: API_URL + a.url })) };
}

export interface TipoCaso { tipo: string; subtipos: string[] }
/** Sin señal vale la última lista recibida. */
export async function apiCatalogo(): Promise<TipoCaso[]> {
  try {
    const { data } = await api.get<TipoCaso[]>('/reportes/catalogo', { timeout: 10_000 });
    guardarTexto('catalogo', JSON.stringify(data)).catch(() => {});
    return data;
  } catch (e) {
    const guardado = await leerTexto('catalogo').catch(() => null);
    if (guardado) return JSON.parse(guardado);
    throw e;
  }
}
