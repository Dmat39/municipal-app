import { Platform } from 'react-native';

/** Cómo reconoce la central este celular, por ejemplo "samsung SM-A155M · Android 14". */
export function nombreDispositivo(): string {
  if (Platform.OS === 'android') {
    const { Brand, Model, Release } = Platform.constants;
    return `${Brand} ${Model} · Android ${Release}`.slice(0, 100);
  }
  if (Platform.OS === 'ios') return `iPhone · iOS ${Platform.Version}`;
  return 'Navegador web';
}
