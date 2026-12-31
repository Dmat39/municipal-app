import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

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

export interface Caso { tipo: string; subtipo: string }

export const guardarPreferencia = (k: string, v: string) => guardar(`pref_${k}`, v);
export const obtenerPreferencia = (k: string) => leer(`pref_${k}`);
