import { Dimensions } from 'react-native';

// Misma fórmula que react-native-size-matters, que usa Alerta SJL: así las dos apps miden igual.
const { width, height } = Dimensions.get('window');
const corto = Math.min(width, height);
const largo = Math.max(width, height);

export const scale = (n: number) => (corto / 350) * n;
export const verticalScale = (n: number) => (largo / 680) * n;
export const moderateScale = (n: number, factor = 0.5) => n + (scale(n) - n) * factor;
