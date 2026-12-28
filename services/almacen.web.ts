import type { Adjunto } from './api';
import type { ArchivosEnvio, Pendiente } from './pendientes';

/** En el navegador las fotos y el audio van a IndexedDB: localStorage solo admite texto y poco. */
const TABLA = 'pendientes';
interface Guardado { blob: Blob; name: string; type: string }
interface Ficha { id: string; p: Pendiente; evidencias: Guardado[]; audio: Guardado | null }

const abrirBase = () => new Promise<IDBDatabase>((ok, mal) => {
  const r = indexedDB.open('municipal', 1);
  r.onupgradeneeded = () => r.result.createObjectStore(TABLA, { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => mal(r.error);
});

async function usar<T>(modo: IDBTransactionMode, hacer: (t: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const base = await abrirBase();
  try {
    return await new Promise<T>((ok, mal) => {
      const tx = base.transaction(TABLA, modo);
      const r = hacer(tx.objectStore(TABLA));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = tx.onabort = () => mal(tx.error);
    });
  } finally {
    base.close();
  }
}

const leer = (id: string) => usar<Ficha>('readonly', (t) => t.get(id));

export async function guardarEnvio(p: Pendiente, { evidencias, audio }: ArchivosEnvio) {
  const copiar = async (a: Adjunto): Promise<Guardado> => ({ blob: await (await fetch(a.uri)).blob(), name: a.name, type: a.type });
  const ficha: Ficha = { id: p.envioId, p, evidencias: await Promise.all(evidencias.map(copiar)), audio: audio && (await copiar(audio)) };
  await usar('readwrite', (t) => t.put(ficha));
}

export const listarEnvios = async () => (await usar<Ficha[]>('readonly', (t) => t.getAll())).map((f) => f.p);

export async function actualizarEnvio(p: Pendiente) {
  const ficha = await leer(p.envioId);
  await usar('readwrite', (t) => t.put({ ...ficha, p }));
}

export async function archivosDe(id: string): Promise<ArchivosEnvio> {
  const { evidencias, audio } = await leer(id);
  const abrir = ({ blob, name, type }: Guardado): Adjunto => ({ uri: URL.createObjectURL(blob), name, type });
  return { evidencias: evidencias.map(abrir), audio: audio && abrir(audio) };
}

export const borrarEnvio = async (id: string) => { await usar('readwrite', (t) => t.delete(id)); };

export const guardarTexto = async (nombre: string, texto: string) => localStorage.setItem(`municipal_${nombre}`, texto);
export const leerTexto = async (nombre: string) => localStorage.getItem(`municipal_${nombre}`);
