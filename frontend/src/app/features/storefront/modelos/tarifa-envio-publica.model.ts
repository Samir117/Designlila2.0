/** Destino activo devuelto por GET /api/v1/shipping-rates. */
export interface TarifaEnvioPublica {
  id: number;
  city: string;
  department: string;
  shipping_cost: string;
}
