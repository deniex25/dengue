import { HttpErrorResponse } from '@angular/common/http';

/** Extrae el mensaje que envía el backend (campo "detail" de FastAPI). */
export function mensajeError(e: unknown, porDefecto = 'No se pudo completar la acción.'): string {
  const err = e as HttpErrorResponse;
  if (err?.status === 0) return 'No hay conexión con el servidor.';
  const detalle = err?.error?.detail;
  if (typeof detalle === 'string') return detalle;
  if (Array.isArray(detalle) && detalle.length) return 'Revise los datos ingresados.';
  if (typeof err?.error === 'string' && err.error.trim()) return err.error.trim().slice(0, 240);
  if (err?.status) return `${porDefecto} (error ${err.status}).`;
  return porDefecto;
}
