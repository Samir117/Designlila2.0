import type { DescuentoCantidadProducto } from '../../modelos/descuento-cantidad.models';
import type { TramoPrecioCantidad } from '../../modelos/precio-cantidad.models';

export interface ProductoPublico {
  id: number;
  sku: string;
  nombre: string;
  slug: string;
  descripcion?: string | null;
  descripcion_corta?: string | null;
  precio: string;
  precio_oferta?: string | null;
  descuento_cantidad?: DescuentoCantidadProducto | null;
  precio_por_cantidad?: TramoPrecioCantidad[];
  destacado: number;
  imagen: string | null;
}

export type OrdenProductosPublicos = 'newest' | 'name' | 'price_asc' | 'price_desc';

export interface ProductoCatalogoPublico extends ProductoPublico {
  categoria: string | null;
  tipo_entrega: 'fisico' | 'digital';
  in_stock: number;
}

export interface ConsultaCatalogoProductos {
  page: number;
  perPage: number;
  sort: OrdenProductosPublicos;
  category?: string;
  search?: string;
}

export interface ProductosPublicosPaginados<TProducto extends ProductoPublico = ProductoPublico> {
  items: TProducto[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}
