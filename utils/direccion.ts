import { Platform } from 'react-native';
import * as Location from 'expo-location';

const LIMITE_MS = 4000;
const unir = (...partes: (string | null | undefined)[]) => [...new Set(partes.filter(Boolean))].join(', ');

async function delCelular(lat: number, lng: number) {
  // En el navegador esta función no existe
  if (Platform.OS === 'web') return '';
  const limite = new Promise<null>((r) => setTimeout(() => r(null), LIMITE_MS));
  const a = (await Promise.race([Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }), limite]))?.[0];
  const calle = a?.street ? [a.street, a.streetNumber].filter(Boolean).join(' ') : a?.name;
  return unir(calle, a?.district ?? a?.city ?? a?.subregion);
}

/** El mismo servicio que usa el sistema de CECOM. Solo recibe las coordenadas. */
async function deOpenStreetMap(lat: number, lng: number) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), LIMITE_MS);
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=es`, { signal: corte.signal });
    if (!r.ok) return '';
    const a = (await r.json()).address ?? {};
    const calle = [a.road ?? a.pedestrian ?? a.footway ?? a.path, a.house_number].filter(Boolean).join(' ');
    return unir(calle, a.neighbourhood ?? a.quarter ?? a.suburb, a.city_district ?? a.city ?? a.town);
  } finally {
    clearTimeout(reloj);
  }
}

/** Calle o avenida de un punto. Vacío si no se pudo saber: es solo referencial. */
export async function direccionDe(lat: number, lng: number): Promise<string> {
  return (await delCelular(lat, lng).catch(() => '')) || (await deOpenStreetMap(lat, lng).catch(() => ''));
}
