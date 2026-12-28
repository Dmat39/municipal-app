import { router } from 'expo-router';

/**
 * Vuelve a la pantalla anterior. Si no hay historial (p. ej. en web tras recargar
 * la página estando en Configuración), va al inicio en lugar de no hacer nada.
 */
export function volver() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
