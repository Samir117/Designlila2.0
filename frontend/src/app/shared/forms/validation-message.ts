import type { ValidationErrors } from '@angular/forms';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function errorParameter(
  errors: ValidationErrors,
  errorName: string,
  parameterName: string,
): unknown {
  const error = errors[errorName];
  return isRecord(error) ? error[parameterName] : null;
}

export function getValidationMessage(
  errors: ValidationErrors | null,
  label: string,
): string | null {
  if (!errors) {
    return null;
  }

  if (errors['required']) {
    return `${label} es obligatorio.`;
  }
  if (errors['requiredTrue']) {
    return `Debes aceptar ${label.toLowerCase()}.`;
  }
  if (errors['email']) {
    return 'Ingresa un correo electrónico válido.';
  }

  const minimumLength = errorParameter(errors, 'minlength', 'requiredLength');
  if (typeof minimumLength === 'number') {
    return `${label} debe tener al menos ${minimumLength} caracteres.`;
  }

  const maximumLength = errorParameter(errors, 'maxlength', 'requiredLength');
  if (typeof maximumLength === 'number') {
    return `${label} no debe superar ${maximumLength} caracteres.`;
  }

  const minimum = errorParameter(errors, 'min', 'min');
  if (typeof minimum === 'number') {
    return `${label} debe ser igual o mayor que ${minimum}.`;
  }

  const maximum = errorParameter(errors, 'max', 'max');
  if (typeof maximum === 'number') {
    return `${label} debe ser igual o menor que ${maximum}.`;
  }

  if (errors['pattern']) {
    return `${label} tiene un formato no válido.`;
  }

  return `${label} no es válido.`;
}
