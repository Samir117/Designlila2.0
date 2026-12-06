export interface ProductDraft {
  category_id: number | null;
  sku: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price: string;
  sale_price: string | null;
  stock_control: boolean;
  minimum_stock: number;
  weight: string | null;
  meta_title: string | null;
  meta_description: string | null;
  featured: boolean;
  inventory_mode: 'simple' | 'variantes';
  images: Array<{ path: string; alt: string; primary: boolean; order: number }>;
  variants?: Array<{
    id?: number;
    sku: string;
    name: string;
    attributes: Record<string, unknown>;
    price: string | null;
    minimum_stock: number;
  }>;
}

export interface CategoryDraft {
  parent_id: number | null;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  meta_title: string | null;
  meta_description: string | null;
  order: number;
}
