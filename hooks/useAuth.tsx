import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  apiActivar, apiCambiarPassword, apiLogin, apiPerfil, apiPresencia, apiSalir, escucharRenovacion, mensajeError, RespuestaLogin, sesionInvalida, Trabajador,
} from '../services/api';
import { cerrarSesion, guardarSesion, obtenerSesion, Sesion } from '../services/storage';

type SesionTrabajador = Sesion<Trabajador>;

interface Auth {
  /** undefined: todavía se está leyendo la sesión guardada */
  sesion: SesionTrabajador | null | undefined;
  /** Por qué se cerró la sesión sola (cesado, bloqueado, la cerró la central, entró en otro celular) */
  aviso: string | null;
  login: (dni: string, password: string) => Promise<void>;
  activar: (dni: string, codigo: string, password: string) => Promise<void>;
  cambiarPassword: (nueva: string) => Promise<void>;
  salir: (aviso?: string) => Promise<void>;
  /** Trae de nuevo sus datos de Gestionate */
  actualizar: () => Promise<void>;
}

const PRESENCIA_MS = 60_000;

const Contexto = createContext<Auth>({} as Auth);
export const useAuth = () => useContext(Contexto);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sesion, setSesion] = useState<SesionTrabajador | null>();
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => { obtenerSesion<Trabajador>().then(setSesion, () => setSesion(null)); }, []);

  useEffect(() => {
    escucharRenovacion((anterior, token) => setSesion((s) => (s?.token === anterior ? { ...s, token } : s)));
  }, []);

  const poner = useCallback(async (s: SesionTrabajador) => {
    await guardarSesion(s);
    setAviso(null);
    setSesion(s);
  }, []);
  const abrir = useCallback(
    (r: RespuestaLogin) => poner({ token: r.access_token, usuario: r.usuario, passwordTemporal: r.passwordTemporal }), [poner]);
  const salir = useCallback(async (motivo?: string) => {
    // Con motivo ya la cerró la central; sin él, se le avisa (si no hay señal, igual sale)
    const abierta = motivo ? null : await obtenerSesion();
    if (abierta) apiSalir(abierta.token).catch(() => {});
    await cerrarSesion();
    setAviso(motivo ?? null);
    setSesion(null);
  }, []);

  // Al abrir la app, al volver a ella y cada minuto: si perdió el acceso, se cierra
  const token = sesion?.token;
  const actualizar = useCallback(async () => {
    if (!token) return;
    try {
      const { id, nombres, apellidos, dni, telefono, cargo, area } = await apiPerfil();
      const guardada = await obtenerSesion<Trabajador>();
      if (guardada?.token !== token) return;
      await poner({ ...guardada, usuario: { id, nombres, apellidos, dni, telefono, cargo, area } });
    } catch (e) {
      // Sin señal se conserva
      if (sesionInvalida(e) && (await obtenerSesion())?.token === token) await salir(mensajeError(e));
    }
  }, [token, poner, salir]);

  useEffect(() => {
    if (!token) return;
    const avisar = async () => {
      if (AppState.currentState !== 'active') return;
      try {
        await apiPresencia();
      } catch (e) {
        if (sesionInvalida(e) && (await obtenerSesion())?.token === token) await salir(mensajeError(e));
      }
    };
    actualizar();
    avisar();
    const reloj = setInterval(avisar, PRESENCIA_MS);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { actualizar(); avisar(); } });
    return () => { clearInterval(reloj); sub.remove(); };
  }, [token, actualizar, salir]);

  return (
    <Contexto.Provider
      value={{
        sesion,
        aviso,
        salir,
        actualizar,
        login: async (dni, password) => abrir(await apiLogin(dni, password)),
        activar: async (dni, codigo, password) => abrir(await apiActivar(dni, codigo, password)),
        cambiarPassword: async (nueva) => {
          await apiCambiarPassword(nueva);
          const abierta = await obtenerSesion<Trabajador>();
          if (abierta) await poner({ ...abierta, passwordTemporal: false });
        },
      }}
    >
      {children}
    </Contexto.Provider>
  );
}
