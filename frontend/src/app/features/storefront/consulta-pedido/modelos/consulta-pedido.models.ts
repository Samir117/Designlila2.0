export type EstadoPedidoConsulta =
  | 'pendiente_pago'
  | 'pago_confirmado'
  | 'en_preparacion'
  | 'listo_para_envio'
  | 'enviado'
  | 'entregado'
  | 'cancelado'
  | 'reembolsado';

export type EstadoPagoConsulta = 'pendiente' | 'reportado' | 'aprobado' | 'rechazado' | null;

/** Respuesta pública limitada del endpoint de consulta de pedidos. */
export interface EstadoPedidoConsultado {
  reference: string;
  status: EstadoPedidoConsulta;
  payment_status: EstadoPagoConsulta;
}
