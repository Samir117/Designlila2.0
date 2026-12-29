import type { DescuentoCantidadProducto } from '../../modelos/descuento-cantidad.models';
import type { TramoPrecioCantidad } from '../../modelos/precio-cantidad.models';

export interface ProductoCarrito {
  id: number;
  sku: string;
  nombre: string;
  slug: string;
  imagen: string | null;
  descripcionCorta?: string | null;
  tipoEntrega: 'fisico' | 'digital';
  modoInventario: 'simple' | 'variantes';
  descuentoCantidad?: DescuentoCantidadProducto | null;
  precioPorCantidad?: TramoPrecioCantidad[];
}

export interface VarianteCarrito {
  id: number;
  sku: string;
  nombre: string;
  atributos: Record<string, unknown>;
}

/** Datos mínimos que necesita el carrito para conservar un producto elegido. */
export interface ProductoParaAgregarCarrito {
  id: number;
  sku: string;
  nombre: string;
  descripcion_corta?: string | null;
  slug: string;
  precio: string;
  precio_oferta: string | null;
  descuento_cantidad?: DescuentoCantidadProducto | null;
  precio_por_cantidad?: TramoPrecioCantidad[];
  tipo_entrega: 'fisico' | 'digital';
  modo_inventario: 'simple' | 'variantes';
  stock: number | null;
  images: Array<{ ruta: string; es_principal: number }>;
}

export interface VarianteParaAgregarCarrito extends VarianteCarrito {
  precio: string;
  stock: number | null;
}

/** Datos de compra conservados como una línea del carrito. */
export interface ItemCarrito {
  producto: ProductoCarrito;
  variante: VarianteCarrito | null;
  precioUnitario: string;
  cantidad: number;
  stockMaximo: number | null;
}

/** Línea lista para presentar, con el subtotal calculado. */
export interface LineaCarrito extends ItemCarrito {
  precioUnitarioFinal: string;
  ahorroUnitario: string;
  ahorroTotal: string;
  descuentoPorcentaje: string | null;
  precioPorCantidadAplicado: boolean;
  mostrarPrecioBase: boolean;
  subtotal: string;
}

/** Destino de envío activo devuelto por GET /api/v1/shipping-rates. */
