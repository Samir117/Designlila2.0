export interface AdminMetrics {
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
}