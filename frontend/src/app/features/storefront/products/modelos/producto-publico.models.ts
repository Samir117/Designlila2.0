export interface ProductoPublico {
  id: number;
  sku: string;
  nombre: string;
  slug: string;
  descripcion?: string | null;
  descripcion_corta?: string | null;
  precio: string;
  precio_oferta?: string | null;
  destacado: number;
  imagen: string | null;
}

export interface ProductosPublicosPaginados {
  items: ProductoPublico[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}
