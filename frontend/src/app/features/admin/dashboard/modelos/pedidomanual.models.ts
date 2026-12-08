export interface CatalogProduct {
  id: number | string;
  sku: string | null;
  nombre: string;
  precio: number | string;
  precio_oferta: number | string | null;
  controlar_stock: number | string;
  modo_inventario: 'simple' | 'variantes' | string;
  tipo_entrega: 'fisico' | 'digital';
  in_stock: number | string;
  estado: number | string;
}

export interface CatalogProductVariant {
  id: number | string;
  sku: string | null;
  nombre: string;
  atributos: Record<string, unknown> | string | null;
  precio: number | string | null;
  stock: number | string;
  estado: number | string;
}

export interface CatalogProductDetail extends CatalogProduct {
  variants: CatalogProductVariant[];
  digital_files: unknown[];
}

export interface ProductSearchResponse {
  items: CatalogProduct[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

export type ManualOrderItem =
  | {
      type: 'catalog';
      product_id: number;
      variant_id?: number;
      quantity: number;
    }
  | {
      type: 'custom';
      name: string;
      sku: string | null;
      unit_price: string;
      quantity: number;
      delivery_type: 'fisico' | 'digital';
    };

export interface ManualOrderPayload {
  customer: {
    name: string;
    last_name: string | null;
    email: string;
    phone: string;
    document: string | null;
  };
  shipping?: {
    recipient: string;
    address: string;
    complement: string | null;
    city: string;
    department: string;
    postal_code: string | null;
    country: string;
  };
  scheduled_date: string;
  scheduled_delivery_date: string;
  items: ManualOrderItem[];
  payment: {
    method: string;
    transaction_reference: string | null;
  };
}

export interface ManualOrderResult {
  reference: string;
  status: string;
  total: string;
  currency: string;
}
