export interface MetricasDashboard {
  orders: {
    total: number;
    pending_payment: number;
    paid: number;
    preparing: number;
    ready_to_ship: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  approved_payments_total: string;
  customers: number;
  active_products: number;
  total_products: number;
  physical_products: number;
  digital_products: number;
}

export interface ProductoMasVendido {
  product_name: string;
  units_sold: number;
  total_sold: string;
}
