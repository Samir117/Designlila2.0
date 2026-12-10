import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { MensajeErrorService } from './mensaje-error.service';

describe('MensajeErrorService', () => {
  const service = new MensajeErrorService();

  it('extrae el mensaje del formato de error del backend', () => {
    const error = new HttpErrorResponse({
      status: 422,
      error: {
        success: false,
        error: { message: 'Ya existe una tarifa para esta ciudad.' },
      },
    });

    expect(service.obtener(error)).toBe('Ya existe una tarifa para esta ciudad.');
  });

  it('usa el mensaje contextual configurado para respuestas 401', () => {
    const error = new HttpErrorResponse({ status: 401 });

    expect(service.obtener(error, { noAutorizado: 'Inicia sesión nuevamente.' }))
      .toBe('Inicia sesión nuevamente.');
  });

  it('muestra un mensaje de conexión cuando la API no responde', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(service.obtener(error)).toContain('No se pudo conectar');
  });

  it('usa un mensaje genérico si el error HTTP no incluye un detalle del backend', () => {
    const error = new HttpErrorResponse({ status: 404 });

    expect(service.obtener(error, { generico: 'No se encontró el recurso.' }))
      .toBe('No se encontró el recurso.');
  });
});
