import { Alert, Platform } from 'react-native';

/**
 * Muestra un aviso simple. En web, Alert.alert de React Native no hace nada,
 * así que se usa el alert del navegador.
 */
export function avisar(titulo: string, mensaje?: string) {
  if (Platform.OS === 'web') {
    window.alert(mensaje ? `${titulo}\n\n${mensaje}` : titulo);
  } else {
    Alert.alert(titulo, mensaje);
  }
}
