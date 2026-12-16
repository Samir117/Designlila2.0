export type OrigenPedido = 'web' | 'manual';

export type EstadoPedido =
  | 'pendiente_pago'
  | 'pago_confirmado'
  | 'en_preparacion'
  | 'listo_para_envio'
  | 'enviado'
  | 'entregado'
  | 'cancelado'
  | 'reembolsado';

export type EstadoEnvioPedido = 'en_preparacion' | 'listo_para_envio' | 'enviado' | 'entregado';

export interface PedidoListado {
  id: number;
  referencia: string;
  nombre_cliente: string;
  email_cliente: string;
  estado: EstadoPedido;
  requiere_envio: 0 | 1;
  origen: OrigenPedido;
  registrado_por: number | null;
  registrado_por_nombre: string | null;
  metodo_pago: string | null;
  subtotal: string;
  costo_envio: string;
  envio_por_cotizar: 0 | 1;
  descuento: string;
  total: string;
  created_at: string;
  scheduled_date: string | null;
  scheduled_delivery_date: string | null;
  categoria: string | null;
  productos: string | null;
  cantidad: number;
}

export interface ListaPedidos {
  items: PedidoListado[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

export interface PedidoDetalle {
  id: number;
  referencia: string;
  cliente_id: number;
  nombre_cliente: string;
  email_cliente: string;
  telefono_cliente: string | null;
  nombre_receptor_envio: string | null;
  direccion_envio: string | null;
  complemento_envio: string | null;
  ciudad_envio: string | null;
  departamento_envio: string | null;
  codigo_postal_envio: string | null;
  pais_envio: string | null;
  subtotal: string;
  costo_envio: string;
  envio_por_cotizar: 0 | 1;
  descuento: string;
  total: string;
  estado: EstadoPedido;
  requiere_envio: 0 | 1;
  origen: OrigenPedido;
  registrado_por: number | null;
  registrado_por_nombre: string | null;
  scheduled_date: string | null;
  scheduled_delivery_date: string | null;
  created_at: string;
  updated_at: string | null;
  items: ArticuloPedido[];
  payments: PagoPedido[];
  history: HistorialEstadoPedido[];
  shipping: EnvioPedido | null;
  digital_downloads: DescargaPedido[];
}

export interface ArticuloPedido {
  id: number;
  producto_id: number | null;
  variante_id: number | null;
  nombre_producto: string;
  nombre_variante: string | null;
  sku_producto: string | null;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  atributos_variante: Record<string, unknown> | string | null;
  tipo_entrega: string;
}

export interface PagoPedido {
  id: number;
  metodo: string;
  referencia_transaccion: string | null;
  monto: string;
  estado: string;
  observaciones: string | null;
  validado_por: number | null;
  fecha_pago: string | null;
  created_at: string;
}

export interface HistorialEstadoPedido {
  id: number;
  usuario_id: number | null;
  estado_anterior: EstadoPedido | null;
  estado_nuevo: EstadoPedido;
  comentario: string | null;
  created_at: string;
}

export interface EnvioPedido {
  id: number;
  transportadora: string | null;
  numero_guia: string | null;
  estado: string;
  fecha_preparacion: string | null;
  fecha_listo: string | null;
  fecha_despacho: string | null;
  fecha_entrega: string | null;
  observaciones: string | null;
}

export interface DescargaPedido {
  id: number;
  detalle_pedido_id: number;
  nombre_original: string;
  max_descargas: number;
  descargas_realizadas: number;
  expira_at: string;
  ultima_descarga_at: string | null;
  revocada_at: string | null;
  estado: 'revocado' | 'expirado' | 'limite_alcanzado' | 'activo';
}

export interface CambioEstadoPedido {
  status: EstadoPedido;
  comment: string | null;
}

export interface CambioEstadoEnvio {
  status: EstadoEnvioPedido;
  observations: string | null;
}

export interface ActualizarEntregaProgramadaPedido {
  scheduled_delivery_date: string | null;
}

export interface RevisionPagoRequest {
  comment: string | null;
}

export interface RevisionPagoResponse {
  status: 'aprobado' | 'rechazado';
  digital_delivery: 'sent' | 'not_applicable' | 'manual_required';
  manual_digital_items: number;
}

export interface PedidoActualizado {
  updated: boolean;
}
