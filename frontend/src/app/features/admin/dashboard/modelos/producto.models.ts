/** Valores monetarios enviados por formularios, idealmente como cadenas decimales. */
export type MontoProductoInput = string | number;

export type ModoInventarioProducto = 'simple' | 'variantes';
export type TipoEntregaProducto = 'fisico' | 'digital';

export interface ProductoImagenInput {
  /** URL HTTPS de Cloudinary o ruta relativa aceptada por el backend. */
  path: string;
  alt?: string | null;
  primary?: boolean;
  sort_order?: number;
}

export interface ProductoVarianteInput {
  /** Se incluye al editar una variante existente; se omite al crearla. */
  id?: number;
  sku: string;
  name: string;
  /** Por ejemplo: { talla: 'M', color: 'Lila' }. */
  attributes?: Record<string, unknown>;
  price?: MontoProductoInput | null;
  /** El stock inicial se administra por el endpoint de ajustes de inventario. */
  stock?: number;
  minimum_stock?: number;
}

/** Cuerpo aceptado por POST /api/v1/admin/products. */
export interface ProductoCreacion {
  sku: string;
  name: string;
  slug: string;
  price: MontoProductoInput;
  category_id?: number | null;
  description?: string | null;
  short_description?: string | null;
  sale_price?: MontoProductoInput | null;
  stock_control?: boolean;
  stock?: number;
  minimum_stock?: number;
  weight?: string | number | null;
  meta_title?: string | null;
  meta_description?: string | null;
  featured?: boolean;
  inventory_mode?: ModoInventarioProducto;
  delivery_type?: TipoEntregaProducto;
  images?: ProductoImagenInput[];
  variants?: ProductoVarianteInput[];
}

export interface ProductoImagenGuardada {
  id: number;
  ruta: string;
  texto_alternativo?: string | null;
  es_principal: number;
  orden: number;
}

export interface ProductoVarianteGuardada {
  id: number;
  sku: string;
  nombre: string;
  atributos: Record<string, unknown>;
  precio: string;
  in_stock: number;
  stock?: number;
  stock_minimo?: number;
  estado?: number;
}

/** Respuesta de creación definida como ProductDetailData en OpenAPI. */
export interface ProductoGuardado {
  id: number;
  categoria_id?: number | null;
  categoria?: string | null;
  sku: string;
  nombre: string;
  slug: string;
  descripcion?: string | null;
  descripcion_corta?: string | null;
  precio: string;
  precio_oferta?: string | null;
  controlar_stock: number;
  peso?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  destacado: number;
  modo_inventario: ModoInventarioProducto;
  tipo_entrega: TipoEntregaProducto;
  created_at?: string;
  in_stock: number;
  images: ProductoImagenGuardada[];
  variants: ProductoVarianteGuardada[];
}

/** Campos que devuelve el listado administrativo GET /api/v1/admin/products. */
export interface ProductoAdminListado {
  id: number;
  categoria_id: number | null;
  categoria: string | null;
  sku: string;
  nombre: string;
  slug: string;
  precio: string;
  precio_oferta: string | null;
  stock: number;
  stock_minimo: number;
  controlar_stock: number;
  destacado: number;
  modo_inventario: ModoInventarioProducto;
  tipo_entrega: TipoEntregaProducto;
  estado: number;
  created_at: string;
  in_stock: number;
  imagen: string | null;
}

/** Detalle completo devuelto por GET /api/v1/admin/products/{id}. */
export interface ProductoAdminDetalle {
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
  stock: number;
  stock_minimo: number;
  controlar_stock: number;
  peso: string | null;
  meta_title: string | null;
  meta_description: string | null;
  destacado: number;
  modo_inventario: ModoInventarioProducto;
  tipo_entrega: TipoEntregaProducto;
  estado: number;
  created_at: string;
  updated_at: string | null;
  images: ProductoImagenGuardada[];
  variants: ProductoVarianteGuardada[];
  digital_files: unknown[];
}

/** Datos paginados devueltos por GET /api/v1/admin/products dentro de `data`. */
export interface ProductosPaginados {
  items: ProductoAdminListado[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

export interface MetricasProductos {
  total_products: number;
  active_products: number;
  physical_products: number;
  digital_products: number;
}
