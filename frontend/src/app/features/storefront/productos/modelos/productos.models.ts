import type { DescuentoCantidadProducto } from '../../modelos/descuento-cantidad.models';
import type { TramoPrecioCantidad } from '../../modelos/precio-cantidad.models';

export type TipoEntregaProductoPublico = 'fisico' | 'digital';
export type ModoInventarioProductoPublico = 'simple' | 'variantes';
export type OrdenProductosPublicos = 'newest' | 'name' | 'price_asc' | 'price_desc';

/** Producto incluido en GET /api/v1/products. */
export interface ProductoListadoPublico {
  id: number;
  categoria_id: number | null;
  categoria: string | null;
  sku: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  descripcion_corta: string | null;
  precio: string;
  precio_oferta: string | null;
  descuento_cantidad: DescuentoCantidadProducto | null;
  precio_por_cantidad?: TramoPrecioCantidad[];
  controlar_stock: number;
  peso: string | null;
  meta_title: string | null;
  meta_description: string | null;
  destacado: number;
  modo_inventario: ModoInventarioProductoPublico;
  tipo_entrega: TipoEntregaProductoPublico;
  created_at: string;
  in_stock: number;
  imagen: string | null;
}

/** Imagen incluida en el detalle público de un producto. */
export interface ImagenProductoPublico {
  id: number;
  ruta: string;
  texto_alternativo: string | null;
  es_principal: number;
  orden: number;
}

/** Variante incluida en el detalle público de un producto. */
export interface VarianteProductoPublico {
  id: number;
  sku: string;
  nombre: string;
  atributos: Record<string, unknown>;
  precio: string;
  stock: number | null;
  in_stock: number;
}

/** Respuesta de GET /api/v1/products/{slug}, con imágenes y variantes. */
export interface ProductoDetallePublico {
  id: number;
  categoria_id: number | null;
  categoria: string | null;
  sku: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  descripcion_corta: string | null;
  precio: string;
  precio_oferta: string | null;
  descuento_cantidad: DescuentoCantidadProducto | null;
  precio_por_cantidad?: TramoPrecioCantidad[];
  controlar_stock: number;
  peso: string | null;
  meta_title: string | null;
  meta_description: string | null;
  destacado: number;
  modo_inventario: ModoInventarioProductoPublico;
  tipo_entrega: TipoEntregaProductoPublico;
  created_at: string;
  stock: number | null;
  in_stock: number;
  images: ImagenProductoPublico[];
  variants: VarianteProductoPublico[];
}

export interface ConsultaProductosPublicos {
  page?: number;
  perPage?: number;
  search?: string;
  category?: string;
  featured?: boolean;
  sort?: OrdenProductosPublicos;
}

export interface ProductosPublicosPaginados {
  items: ProductoListadoPublico[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}
