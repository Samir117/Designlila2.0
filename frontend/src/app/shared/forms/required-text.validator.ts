import type { ValidationErrors, ValidatorFn } from '@angular/forms';

export const requiredTextValidator: ValidatorFn = (control): ValidationErrors | null => {
  const value = control.value;
  return value == null || (typeof value === 'string' && value.trim().length === 0)
    ? { required: true }
    : null;
};
