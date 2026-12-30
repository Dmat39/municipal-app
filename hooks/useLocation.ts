import { useState, useCallback } from 'react';
import * as Location from 'expo-location';

interface Coordenadas {
  lat: number;
  lng: number;
}

interface EstadoUbicacion {
  coordenadas: Coordenadas | null;
  cargando: boolean;
  error: string | null;
}

function toCoords(pos: Location.LocationObject): Coordenadas {
  return { lat: pos.coords.latitude, lng: pos.coords.longitude };
}

function raceTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  const timer = new Promise<null>((resolve) => setTimeout(() => resolve(null), ms));
  return Promise.race([promise, timer]);
}

export function useLocation() {
  const [estado, setEstado] = useState<EstadoUbicacion>({
    coordenadas: null,
    cargando: false,
    error: null,
  });

  const obtenerUbicacion = useCallback(async (): Promise<Coordenadas | null> => {
    setEstado({ coordenadas: null, cargando: true, error: null });

    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      setEstado({
        coordenadas: null,
        cargando: false,
        error: 'Permiso de ubicación denegado. Actívalo en Configuración.',
      });
      return null;
    }

    try {
      // A la vez, para no sumar esperas: si el GPS preciso no llega en 8 s, la de red suele estar lista
      const pedir = (accuracy: Location.Accuracy, ms: number) =>
        raceTimeout(Location.getCurrentPositionAsync({ accuracy }), ms).catch(() => null);
      const porRed = pedir(Location.Accuracy.Balanced, 13_000);
      const posicion = (await pedir(Location.Accuracy.High, 8_000))
        ?? (await porRed)
        // Última posición conocida (≤ 2 min de antigüedad)
        ?? (await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000 }));

      if (!posicion) throw new Error('Sin ubicación disponible');

      const coordenadas = toCoords(posicion);
      setEstado({ coordenadas, cargando: false, error: null });
      return coordenadas;
    } catch {
      setEstado({
        coordenadas: null,
        cargando: false,
        error: 'No se pudo obtener tu ubicación. Verifica que el GPS esté activado.',
      });
      return null;
    }
  }, []);

  return {
    coordenadas: estado.coordenadas,
    cargando: estado.cargando,
    error: estado.error,
    obtenerUbicacion,
  };
}
