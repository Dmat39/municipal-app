import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { AxiosError } from 'axios';
import { apiRegistrar, ESPERA_PENDIENTE_MS, mensajeError, NuevoRegistro } from '../services/api';
import { actualizarEnvio, archivosDe, borrarEnvio, guardarEnvio, listarEnvios } from '../services/almacen';
import type { Pendiente } from '../services/pendientes';
import { useAuth } from './useAuth';

const REINTENTAR_MS = 60_000;

interface Cola {
  pendientes: Pendiente[];
  enviando: boolean;
  guardar: (r: NuevoRegistro) => Promise<void>;
  enviarAhora: () => Promise<void>;
  reintentar: (id: string) => Promise<void>;
  descartar: (id: string) => Promise<void>;
}

const Contexto = createContext<Cola>({} as Cola);
export const usePendientes = () => useContext(Contexto);

/** Registros guardados sin señal: se envían solos al abrir la app, al volver a ella y cada minuto. */
export function PendientesProvider({ children }: { children: React.ReactNode }) {
  const { sesion } = useAuth();
  const dni = sesion?.usuario.dni;
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);

  const cargar = useCallback(async () => {
    const mios = dni ? (await listarEnvios()).filter((p) => p.dni === dni).sort((a, b) => a.guardadoEn.localeCompare(b.guardadoEn)) : [];
    setPendientes(mios);
    return mios;
  }, [dni]);

  const enviarAhora = useCallback(async () => {
    if (ocupado.current || !dni) return;
    ocupado.current = true;
    try {
      const porEnviar = (await cargar()).filter((p) => !p.rechazo);
      if (!porEnviar.length) return;
      setEnviando(true);
      for (const p of porEnviar) {
        const { dni: _dni, guardadoEn, rechazo, ...registro } = p;
        try {
          await apiRegistrar({ ...registro, ...(await archivosDe(p.envioId)) }, ESPERA_PENDIENTE_MS);
          await borrarEnvio(p.envioId);
        } catch (e) {
          const estado = e instanceof AxiosError ? e.response?.status : undefined;
          // Sin señal, sesión cerrada o central ocupada: se intenta luego. Lo demás no se arregla insistiendo
          if (!estado || estado === 401 || estado === 429 || estado >= 500) break;
          await actualizarEnvio({ ...p, rechazo: mensajeError(e) });
        }
        await cargar();
      }
    } catch {
      // No se pudo leer lo guardado: se vuelve a intentar en un minuto
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }, [dni, cargar]);

  useEffect(() => {
    enviarAhora();
    if (!dni) { setPendientes([]); return; }
    const reloj = setInterval(enviarAhora, REINTENTAR_MS);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') enviarAhora(); });
    if (Platform.OS === 'web') window.addEventListener('online', enviarAhora);
    return () => {
      clearInterval(reloj);
      sub.remove();
      if (Platform.OS === 'web') window.removeEventListener('online', enviarAhora);
    };
  }, [dni, enviarAhora]);

  const guardar = useCallback(async ({ evidencias, audio, ...r }: NuevoRegistro) => {
    const guardadoEn = new Date().toISOString();
    // Llegará más tarde: se conserva cuándo pasó
    await guardarEnvio({ ...r, ocurridoEn: r.ocurridoEn ?? guardadoEn, dni: dni!, guardadoEn }, { evidencias, audio });
    await cargar();
  }, [dni, cargar]);

  const reintentar = useCallback(async (id: string) => {
    const p = (await listarEnvios()).find((x) => x.envioId === id);
    if (p) await actualizarEnvio({ ...p, rechazo: undefined });
    await enviarAhora();
  }, [enviarAhora]);

  const descartar = useCallback(async (id: string) => { await borrarEnvio(id); await cargar(); }, [cargar]);

  return <Contexto.Provider value={{ pendientes, enviando, guardar, enviarAhora, reintentar, descartar }}>{children}</Contexto.Provider>;
}

