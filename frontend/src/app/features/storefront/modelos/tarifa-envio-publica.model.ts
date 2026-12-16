/** Destino colombiano devuelto por GET /api/v1/shipping-rates. */
export interface TarifaEnvioPublica {
  id: string;
  city: string;
  department: string;
  shipping_cost: string | null;
  rate_type: 'fixed' | 'carrier_quote';
}
