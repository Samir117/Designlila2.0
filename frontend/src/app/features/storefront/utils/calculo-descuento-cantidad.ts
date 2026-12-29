import type { TramoPrecioCantidad } from '../modelos/precio-cantidad.models';

export function buscarTramoPrecioCantidad(
  tramos: readonly TramoPrecioCantidad[] | null | undefined,
  cantidad: number,
): TramoPrecioCantidad | null {
  return (
    tramos?.find(
      (tramo) =>
        cantidad >= tramo.cantidad_desde &&
        (tramo.cantidad_hasta === null || cantidad <= tramo.cantidad_hasta),
    ) ?? null
  );
}

export function calcularPrecioConDescuento(precio: string, porcentaje: string): string {
  const precioCents = centavos(precio);
  const porcentajeBasisPoints = porcentajeEnPuntosBase(porcentaje);
  const descuentoCents = Math.min(
    Math.max(0, precioCents - 1),
    Math.floor((precioCents * porcentajeBasisPoints + 5000) / 10000),
  );

  return precioFormateado(precioCents - descuentoCents);
}

export function precioBaseVigente(precio: string, precioOferta: string | null | undefined): string {
  if (!precioOferta || centavos(precioOferta) >= centavos(precio)) return precio;
  return precioOferta;
}

export function tieneOfertaVigente(precio: string, precioOferta: string | null | undefined): boolean {
  return Boolean(precioOferta && centavos(precioOferta) < centavos(precio));
}

export function calcularAhorroTotal(
  precio: string,
  porcentaje: string,
  cantidad: number,
): string {
  const precioCents = centavos(precio);
  const precioFinalCents = centavos(calcularPrecioConDescuento(precio, porcentaje));
  return precioFormateado((precioCents - precioFinalCents) * cantidad);
}

export function precioFormateadoDesdeCentavos(valorEnCentavos: number): string {
  return precioFormateado(valorEnCentavos);
}

export function centavosDesdePrecio(precio: string): number {
  return centavos(precio);
}

function centavos(precio: string): number {
  const [entero = '0', decimal = ''] = precio.split('.');
  const resultado = Number(entero) * 100 + Number((decimal + '00').slice(0, 2));
  return Number.isSafeInteger(resultado) && resultado >= 0 ? resultado : 0;
}

function porcentajeEnPuntosBase(porcentaje: string): number {
  const [entero = '0', decimal = ''] = porcentaje.split('.');
  return Number(entero) * 100 + Number((decimal + '00').slice(0, 2));
}

function precioFormateado(valorEnCentavos: number): string {
  const entero = Math.floor(valorEnCentavos / 100);
  const decimal = String(valorEnCentavos % 100).padStart(2, '0');
  return `${entero}.${decimal}`;
}
