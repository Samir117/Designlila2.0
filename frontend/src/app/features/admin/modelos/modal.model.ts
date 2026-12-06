export const MODAL_TYPES = {
  PRODUCT: 'producto',
  ORDER: 'pedido',
} as const;

export type ModalType = (typeof MODAL_TYPES)[keyof typeof MODAL_TYPES];
