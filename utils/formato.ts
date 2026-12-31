const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y']);

/** "ÁNGELA  TORRES DE LA CRUZ" → "Ángela Torres de la Cruz". */
export const nombrePropio = (s: string) =>
  s.trim().toLocaleLowerCase('es').split(/\s+/)
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : p.replace(/(^|[-'’])(\p{L})/gu, (_, antes, letra) => antes + letra.toLocaleUpperCase('es'))))
    .join(' ');

/** "900000000" → "900 000 000". Lo que no sea un celular de 9 dígitos queda como vino. */
export const telefonoLegible = (s: string) =>
  (/^\d{9}$/.test(s.replace(/\s/g, '')) ? s.replace(/\s/g, '').replace(/(\d{3})(?=\d)/g, '$1 ') : s);

/** Deja ver solo los tres últimos dígitos: "•••••338". */
export const dniOculto = (dni: string) => '•'.repeat(Math.max(0, dni.length - 3)) + dni.slice(-3);
