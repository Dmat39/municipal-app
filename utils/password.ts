/** Qué falta corregir en una contraseña nueva; null si está bien. */
export function errorPassword(password: string, repetida: string) {
  if (password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
  return password === repetida ? null : 'Las contraseñas no son iguales. Escríbelas otra vez.';
}
