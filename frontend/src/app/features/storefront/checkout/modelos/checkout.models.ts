export type MetodoPagoCheckout = 'nequi' | 'llave' | 'daviplata';

export interface ClienteCheckoutInput {
  name: string;
  last_name: string | null;
  email: string;
  phone: string;
  document: string | null;
}

export interface EnvioCheckoutInput {
  recipient: string;
  address: string;
  complement: string | null;
  city: string;
  department: string;
  postal_code: string | null;
  country: string;
}

export interface ArticuloPedidoCheckoutInput {
  product_id: number;
  variant_id?: number;
  quantity: number;
}

export interface CrearPedidoCheckoutInput {
  customer: ClienteCheckoutInput;
  shipping?: EnvioCheckoutInput;
  items: ArticuloPedidoCheckoutInput[];
}

export interface ArticuloPedidoCheckout {
  name: string;
  variant_name: string | null;
  sku: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
  delivery_type: 'fisico' | 'digital';
}

export interface ArticuloResumenCheckout {
  id: number;
  nombre: string;
  detalle: string | null;
  tipoEntrega: 'fisico' | 'digital';
  cantidad: number;
  subtotal: string;
}

export interface PedidoCheckoutCreado {
  reference: string;
  status: string;
  requires_shipping: boolean;
  subtotal: string;
  discount: string;
  shipping_cost: string;
  shipping_quote_pending: boolean;
  total: string;
  currency: string;
  items: ArticuloPedidoCheckout[];
}

export interface PedidoCheckoutFinalizado extends PedidoCheckoutCreado {
  payment_id: number;
  payment_status: 'reportado';
  scheduled_date: string;
  scheduled_delivery_date: null;
}

export interface OpcionMetodoPago {
  label: string;
  value: MetodoPagoCheckout;
}

export interface ReportePagoCheckout {
  order_reference: string;
  email: string;
  method: MetodoPagoCheckout;
  transaction_reference: string | null;
  receipt: File;
}

export interface PagoCheckoutReportado {
  payment_id: number;
  status: 'reportado';
}

export interface EstadoPedidoCheckout {
  reference: string;
  status: string;
  payment_status: string | null;
}
