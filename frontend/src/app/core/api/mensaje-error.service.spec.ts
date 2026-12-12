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

  it('traduce el conflicto genérico de datos del backend', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: {
        success: false,
        error: { message: 'The requested change conflicts with existing data.' },
      },
    });

    expect(service.obtener(error)).toBe(
      'No se pudo guardar porque el cambio entra en conflicto con datos existentes. Revisa si algún dato ya existe o está siendo utilizado por otro registro.',
    );
  });

  it('conserva los mensajes específicos de conflictos 409', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: {
        success: false,
        error: { message: 'El SKU ya está asignado a otro producto.' },
      },
    });

    expect(service.obtener(error)).toBe('El SKU ya está asignado a otro producto.');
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
