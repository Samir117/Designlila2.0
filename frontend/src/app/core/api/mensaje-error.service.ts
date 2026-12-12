import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';

export interface MensajesErrorApi {
  conexion?: string;
  noAutorizado?: string;
  sinPermiso?: string;
  servidor?: string;
  generico?: string;
}

@Injectable({ providedIn: 'root' })
export class MensajeErrorService {
  obtener(error: unknown, mensajes: MensajesErrorApi = {}): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return mensajes.conexion
          ?? 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.';
      }

      if (error.status === 401 && mensajes.noAutorizado) {
        return mensajes.noAutorizado;
      }

      if (error.status === 403 && mensajes.sinPermiso) {
        return mensajes.sinPermiso;
      }

      const mensajeBackend = this.leerMensajeBackend(error.error);
      if (error.status === 409 && mensajeBackend === 'The requested change conflicts with existing data.') {
        return 'No se pudo guardar porque el cambio entra en conflicto con datos existentes. Revisa si algún dato ya existe o está siendo utilizado por otro registro.';
      }

      if (error.status >= 500) {
        return mensajes.servidor
          ?? 'El servidor no pudo completar la solicitud. Inténtalo más tarde.';
      }

      if (mensajeBackend) {
        return mensajeBackend;
      }

      return mensajes.generico
        ?? 'No se pudo completar la solicitud. Inténtalo de nuevo.';
    }

    return error instanceof Error
      ? error.message
      : mensajes.generico ?? 'No se pudo completar la solicitud. Inténtalo de nuevo.';
  }

  private leerMensajeBackend(respuesta: unknown): string | null {
    if (typeof respuesta !== 'object' || respuesta === null || !('error' in respuesta)) {
      return null;
    }

    const detalle = respuesta.error;
    if (
      typeof detalle !== 'object' ||
      detalle === null ||
      !('message' in detalle) ||
      typeof detalle.message !== 'string' ||
      detalle.message.trim() === ''
    ) {
      return null;
    }

    return detalle.message;
  }
}
