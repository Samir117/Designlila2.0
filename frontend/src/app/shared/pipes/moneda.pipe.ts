import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'moneda',
  standalone: true,
})
export class MonedaPipe implements PipeTransform {
  transform(value: number | string | null | undefined, currencyCode = 'COP'): string {
    if (value === null || value === undefined || value === '') {
      return 'Precio no disponible';
    }

    const amount = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(amount)) {
      return 'Precio no disponible';
    }

    try {
      return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: currencyCode,
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return 'Precio no disponible';
    }
  }
}
