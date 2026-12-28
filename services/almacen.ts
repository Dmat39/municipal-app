import { Directory, File, Paths } from 'expo-file-system';
import type { Adjunto } from './api';
import type { ArchivosEnvio, Pendiente } from './pendientes';

/** Lo que se guarda en el celular sin señal. Va en documentos: el sistema no lo borra por falta de espacio. */
const raiz = new Directory(Paths.document, 'municipal');
const pendientes = new Directory(raiz, 'pendientes');
const carpeta = (id: string) => new Directory(pendientes, id);
const FICHA = 'ficha.json';

/** Se guarda solo el nombre: la ruta de la app cambia al actualizarla. */
interface Ficha { p: Pendiente; evidencias: Guardado[]; audio: Guardado | null }
interface Guardado { archivo: string; name: string; type: string }

const leer = (id: string): Ficha => JSON.parse(new File(carpeta(id), FICHA).textSync());

export async function guardarEnvio(p: Pendiente, { evidencias, audio }: ArchivosEnvio) {
  const dir = carpeta(p.envioId);
  dir.create({ intermediates: true, idempotent: true });
  const copiar = (a: Adjunto, i: number): Guardado => {
    const archivo = `${i}-${a.name.replace(/[^\w.-]/g, '_')}`;
    const destino = new File(dir, archivo);
    if (destino.exists) destino.delete();
    new File(a.uri).copy(destino);
    return { archivo, name: a.name, type: a.type };
  };
  const ficha: Ficha = { p, evidencias: evidencias.map(copiar), audio: audio && copiar(audio, evidencias.length) };
  // La ficha al final: si algo falla antes, no queda un registro a medias en la lista
  new File(dir, FICHA).write(JSON.stringify(ficha));
}

export async function listarEnvios(): Promise<Pendiente[]> {
  if (!pendientes.exists) return [];
  return pendientes.list().flatMap((d) => {
    try { return d instanceof Directory ? [leer(d.name).p] : []; } catch { return []; }
  });
}

export async function actualizarEnvio(p: Pendiente) {
  new File(carpeta(p.envioId), FICHA).write(JSON.stringify({ ...leer(p.envioId), p }));
}

export async function archivosDe(id: string): Promise<ArchivosEnvio> {
  const { evidencias, audio } = leer(id);
  const abrir = ({ archivo, name, type }: Guardado): Adjunto => ({ uri: new File(carpeta(id), archivo).uri, name, type });
  return { evidencias: evidencias.map(abrir), audio: audio && abrir(audio) };
}

export async function borrarEnvio(id: string) {
  if (carpeta(id).exists) carpeta(id).delete();
}

export async function guardarTexto(nombre: string, texto: string) {
  raiz.create({ intermediates: true, idempotent: true });
  new File(raiz, `${nombre}.json`).write(texto);
}
export async function leerTexto(nombre: string): Promise<string | null> {
  const f = new File(raiz, `${nombre}.json`);
  return f.exists ? f.textSync() : null;
}
