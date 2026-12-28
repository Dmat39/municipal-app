import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { mismoCaso } from '../constants/categorias';

const web = Platform.OS === 'web';
const guardar = async (k: string, v: string) => (web ? localStorage.setItem(k, v) : SecureStore.setItemAsync(k, v));
const leer = async (k: string) => (web ? localStorage.getItem(k) : SecureStore.getItemAsync(k));
const borrar = async (k: string) => (web ? localStorage.removeItem(k) : SecureStore.deleteItemAsync(k));

async function leerJson<T>(clave: string): Promise<T | null> {
  try {
    return JSON.parse((await leer(clave)) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

export interface Sesion<U = unknown> { token: string; usuario: U; passwordTemporal: boolean }

const SESION = 'municipal_sesion';
export const guardarSesion = (s: Sesion) => guardar(SESION, JSON.stringify(s));
export const obtenerSesion = <U>() => leerJson<Sesion<U>>(SESION);
export const cerrarSesion = () => borrar(SESION);

/** Clave que entrega la central al activar: sin ella este celular no puede entrar. Se conserva al cerrar sesión. */
const claveDispositivo = (dni: string) => `municipal_dispositivo_${dni}`;
export const guardarDispositivo = (dni: string, id: string) => guardar(claveDispositivo(dni), id);
export const obtenerDispositivo = (dni: string) => leer(claveDispositivo(dni));

/** Últimos casos que registró en este celular: son los que más repite en su turno. */
const RECIENTES = 'municipal_casos';
const MAX_RECIENTES = 6;
export interface Caso { tipo: string; subtipo: string }
export const casosRecientes = async () => (await leerJson<Caso[]>(RECIENTES)) ?? [];
export async function recordarCaso(caso: Caso): Promise<Caso[]> {
  const otros = (await casosRecientes()).filter((c) => !mismoCaso(c.subtipo, caso.subtipo));
  const lista = [caso, ...otros].slice(0, MAX_RECIENTES);
  await guardar(RECIENTES, JSON.stringify(lista));
  return lista;
}

export const guardarPreferencia = (k: string, v: string) => guardar(`pref_${k}`, v);
export const obtenerPreferencia = (k: string) => leer(`pref_${k}`);
