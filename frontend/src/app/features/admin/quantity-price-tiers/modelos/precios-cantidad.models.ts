import type { TramoPrecioCantidad } from '../../../storefront/modelos/precio-cantidad.models';
import type { DescuentoCantidadProducto } from '../../../storefront/modelos/descuento-cantidad.models';

export interface ProductoPrecioCantidadAdmin {
  id: number;
  sku: string;
  nombre: string;
  precio: string;
  precio_oferta: string | null;
  tipo_entrega: 'fisico' | 'digital';
  descuento_cantidad: DescuentoCantidadProducto | null;
  precio_por_cantidad: TramoPrecioCantidad[];
}

export interface ProductosPrecioCantidadPaginados {
  items: ProductoPrecioCantidadAdmin[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

export interface GuardarPreciosCantidadInput {
  tiers: Array<{
    quantity_from: number;
    quantity_to: number | null;
    unit_price: string;
  }>;
}
