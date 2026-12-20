import type { DescuentoCantidadProducto } from '../../../storefront/modelos/descuento-cantidad.models';

export interface ProductoDescuentoCantidadAdmin {
  id: number;
  sku: string;
  nombre: string;
  precio: string;
  precio_oferta: string | null;
  tipo_entrega: 'fisico' | 'digital';
  descuento_cantidad: DescuentoCantidadProducto | null;
}

export interface ProductosDescuentoCantidadPaginados {
  items: ProductoDescuentoCantidadAdmin[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

export interface GuardarDescuentoCantidadInput {
  percentage: string;
  minimum_quantity: number;
}
