// Es nativo: si la app instalada aún no lo incluye, la foto se envía como salió
let Manipulador: typeof import('expo-image-manipulator') | null = null;
try {
  Manipulador = require('expo-image-manipulator');
} catch {
  Manipulador = null;
}

/** Suficiente para leer una placa al ampliar; una foto de 12 MP pesa varias veces más y tarda con poca señal */
const LADO_MAX = 1920;

interface Foto { uri: string; width: number; height: number }

/** Devuelve la foto reducida (JPEG), o null si no hizo falta o no se pudo. */
export async function reducirFoto({ uri, width, height }: Foto): Promise<string | null> {
  if (!Manipulador || Math.max(width, height) <= LADO_MAX) return null;
  try {
    const imagen = await Manipulador.ImageManipulator.manipulate(uri)
      .resize(width >= height ? { width: LADO_MAX } : { height: LADO_MAX })
      .renderAsync();
    return (await imagen.saveAsync({ compress: 0.7, format: Manipulador.SaveFormat.JPEG })).uri;
  } catch {
    return null;
  }
}
