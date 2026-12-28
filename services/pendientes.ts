import type { Adjunto, NuevoRegistro } from './api';

/** Registro que espera señal. Pertenece a quien lo hizo: otro trabajador en este celular no lo envía. */
export interface Pendiente extends Omit<NuevoRegistro, 'evidencias' | 'audio'> {
  dni: string;
  guardadoEn: string;
  /** Por qué la central no lo aceptó; no se vuelve a intentar solo */
  rechazo?: string;
}
export interface ArchivosEnvio { evidencias: Adjunto[]; audio: Adjunto | null }
