import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { AdminAuthService } from '../../../../../core/auth/admin-auth.service';
import type { AdminUser } from '../../../../../core/auth/admin-user.model';
import type { PedidoDetalle } from '../../modelos/pedidos.models';
import { PedidosService } from '../../services/pedidos.service';
import { OrderDetailModalComponent } from './order-detail-modal.component';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;
let originalCreateObjectURL: PropertyDescriptor | undefined;
let originalRevokeObjectURL: PropertyDescriptor | undefined;

const order: PedidoDetalle = {
  id: 25,
  referencia: 'DL-ORDER-25',
  cliente_id: 16,
  nombre_cliente: 'María Diseño',
  email_cliente: 'maria@example.com',
  telefono_cliente: '3001234567',
  nombre_receptor_envio: 'María Diseño',
  direccion_envio: 'Calle 10 # 20-30',
  complemento_envio: 'Apto 301',
  ciudad_envio: 'Bogotá',
  departamento_envio: 'Cundinamarca',
  codigo_postal_envio: '110111',
  pais_envio: 'Colombia',
  subtotal: '125000.00',
  costo_envio: '12000.00',
  envio_por_cotizar: 0,
  descuento: '5000.00',
  total: '132000.00',
  estado: 'pago_confirmado',
  requiere_envio: 1,
  origen: 'web',
  registrado_por: null,
  registrado_por_nombre: null,
  scheduled_date: '2026-12-10',
  scheduled_delivery_date: '2026-12-15',
  created_at: '2026-12-09T15:00:00',
  updated_at: null,
  items: [
    {
      id: 1,
      producto_id: 4,
      variante_id: 8,
      nombre_producto: 'Vestido violeta',
      nombre_variante: 'Talla M',
      sku_producto: 'VES-M',
      cantidad: 2,
      precio_unitario: '62500.00',
      subtotal: '125000.00',
      atributos_variante: { color: 'Violeta' },
      tipo_entrega: 'fisico',
    },
  ],
  payments: [
    {
      id: 2,
      metodo: 'transferencia',
      referencia_transaccion: 'TRX-123',
      monto: '132000.00',
      estado: 'aprobado',
      observaciones: null,
      validado_por: 3,
      fecha_pago: '2026-12-09T15:10:00',
      created_at: '2026-12-09T15:05:00',
    },
  ],
  history: [
    {
      id: 3,
      usuario_id: 3,
      estado_anterior: 'pendiente_pago',
      estado_nuevo: 'pago_confirmado',
      comentario: null,
      created_at: '2026-12-09T15:10:00',
    },
  ],
  shipping: {
    id: 5,
    transportadora: 'Mensajería',
    numero_guia: null,
    estado: 'pago_confirmado',
    fecha_preparacion: null,
    fecha_listo: null,
    fecha_despacho: null,
    fecha_entrega: null,
    observaciones: null,
  },
  digital_downloads: [],
};

const pendingPaymentOrder: PedidoDetalle = {
  ...order,
  estado: 'pendiente_pago',
  payments: [{ ...order.payments[0], estado: 'reportado' }],
};

const approvedPaymentOrder: PedidoDetalle = {
  ...pendingPaymentOrder,
  estado: 'pago_confirmado',
  payments: [{ ...pendingPaymentOrder.payments[0], estado: 'aprobado' }],
};

const manualPendingOrder: PedidoDetalle = {
  ...pendingPaymentOrder,
  origen: 'manual',
  payments: [{ ...pendingPaymentOrder.payments[0], estado: 'pendiente' }],
};

const manualPaidOrder: PedidoDetalle = {
  ...approvedPaymentOrder,
  origen: 'manual',
};

const pedidosServiceMock = {
  getPedido: vi.fn(),
  cambiarEstado: vi.fn(),
  cambiarEstadoEnvio: vi.fn(),
  aprobarPago: vi.fn(),
  rechazarPago: vi.fn(),
  getComprobantePago: vi.fn(),
};

const adminUser = signal<AdminUser | null>({
  id: 3,
  name: 'Administradora',
  email: 'admin@example.com',
  roles: ['Administradora'],
  permissions: ['pedidos.gestionar', 'envios.gestionar'],
});

describe('OrderDetailModalComponent', () => {
  beforeEach(async () => {
    originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
    originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    originalRevokeObjectURL = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:payment-receipt'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });

    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pedidos.gestionar', 'envios.gestionar'],
    });
    pedidosServiceMock.getPedido.mockReset().mockReturnValue(of(order));
    pedidosServiceMock.cambiarEstado.mockReset().mockReturnValue(of({ updated: true }));
    pedidosServiceMock.cambiarEstadoEnvio.mockReset().mockReturnValue(of({ updated: true }));
    pedidosServiceMock.aprobarPago.mockReset().mockReturnValue(
      of({
        status: 'aprobado',
        digital_delivery: 'not_applicable',
        manual_digital_items: 0,
      }),
    );
    pedidosServiceMock.rechazarPago.mockReset().mockReturnValue(
      of({
        status: 'rechazado',
        digital_delivery: 'not_applicable',
        manual_digital_items: 0,
      }),
    );
    pedidosServiceMock.getComprobantePago.mockReset().mockReturnValue(of(new Blob()));

    await TestBed.configureTestingModule({
      imports: [OrderDetailModalComponent],
      providers: [
        { provide: AdminAuthService, useValue: { user: adminUser.asReadonly() } },
        { provide: PedidosService, useValue: pedidosServiceMock },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    if (originalShowModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    }

    if (originalClose) {
      Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    }

    if (originalCreateObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
    } else {
      Reflect.deleteProperty(URL, 'createObjectURL');
    }
    if (originalRevokeObjectURL) {
      Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
    } else {
      Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });

  it('loads and displays customer, product, payment, and shipping details', async () => {
    const fixture = await openModal();
    const text = fixture.nativeElement.textContent as string;

    expect(pedidosServiceMock.getPedido).toHaveBeenCalledWith(order.id);
    expect(text).toContain(order.nombre_cliente);
    expect(text).toContain(order.email_cliente);
    expect(text).toContain(order.direccion_envio);
    expect(text).toContain(order.items[0].nombre_producto);
    expect(text).toContain(order.items[0].nombre_variante);
    expect(text).toContain(order.payments[0].referencia_transaccion);
    expect(text).toContain(order.shipping?.transportadora);
  });

  it('uses the shipping endpoint for a permitted next shipping state and reloads the detail', async () => {
    pedidosServiceMock.getPedido
      .mockReturnValueOnce(of(order))
      .mockReturnValueOnce(of({ ...order, estado: 'en_preparacion' }));
    const fixture = await openModal();
    const select = fixture.nativeElement.querySelector(
      'select[id="order-next-status"]',
    ) as HTMLSelectElement;
    select.value = 'en_preparacion';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(select.value).toBe('en_preparacion');

    const submit = fixture.nativeElement.querySelector(
      'section[aria-labelledby="change-heading"] button[type="submit"]',
    ) as HTMLButtonElement;
    submit.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pedidosServiceMock.cambiarEstadoEnvio).toHaveBeenCalledWith(order.id, {
      status: 'en_preparacion',
      observations: null,
    });
    expect(pedidosServiceMock.cambiarEstado).not.toHaveBeenCalled();
    expect(pedidosServiceMock.getPedido).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('El estado del pedido se actualizó.');
  });

  it('lets order managers advance to the next valid state without shipping permission', async () => {
    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pedidos.gestionar'],
    });
    pedidosServiceMock.getPedido
      .mockReturnValueOnce(of(order))
      .mockReturnValueOnce(of({ ...order, estado: 'en_preparacion' }));
    const fixture = await openModal();
    const select = fixture.nativeElement.querySelector(
      'select[id="order-next-status"]',
    ) as HTMLSelectElement;
    const availableStatuses = Array.from(select.options).map((option) => option.value);

    expect(availableStatuses).toContain('en_preparacion');
    expect(availableStatuses).toContain('cancelado');

    select.value = 'en_preparacion';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    const submit = fixture.nativeElement.querySelector(
      'section[aria-labelledby="change-heading"] button[type="submit"]',
    ) as HTMLButtonElement;
    submit.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pedidosServiceMock.cambiarEstado).toHaveBeenCalledWith(order.id, {
      status: 'en_preparacion',
      comment: null,
    });
    expect(pedidosServiceMock.cambiarEstadoEnvio).not.toHaveBeenCalled();
  });

  it('lets managers skip shipping states on paid manual orders', async () => {
    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pedidos.gestionar'],
    });
    pedidosServiceMock.getPedido
      .mockReturnValueOnce(of(manualPaidOrder))
      .mockReturnValueOnce(of({ ...manualPaidOrder, estado: 'entregado' }));
    const fixture = await openModal();
    const select = fixture.nativeElement.querySelector(
      'select[id="order-next-status"]',
    ) as HTMLSelectElement;
    const availableStatuses = Array.from(select.options).map((option) => option.value);

    expect(availableStatuses).toContain('entregado');
    expect(availableStatuses).toContain('enviado');

    select.value = 'entregado';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    buttonByText(fixture, 'Guardar estado').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pedidosServiceMock.cambiarEstado).toHaveBeenCalledWith(order.id, {
      status: 'entregado',
      comment: null,
    });
    expect(pedidosServiceMock.cambiarEstadoEnvio).not.toHaveBeenCalled();
  });

  it('approves payment when a manual order is changed to paid from the status selector', async () => {
    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pedidos.gestionar', 'pagos.validar'],
    });
    pedidosServiceMock.getPedido
      .mockReturnValueOnce(of(manualPendingOrder))
      .mockReturnValueOnce(of(manualPaidOrder));
    const fixture = await openModal();
    const select = fixture.nativeElement.querySelector(
      'select[id="order-next-status"]',
    ) as HTMLSelectElement;

    select.value = 'pago_confirmado';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    buttonByText(fixture, 'Guardar estado').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Al aprobar, el pedido pasará a Pago confirmado',
    );

    buttonByText(fixture, 'Confirmar aprobación').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pedidosServiceMock.aprobarPago).toHaveBeenCalledWith(2, { comment: null });
    expect(pedidosServiceMock.cambiarEstado).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      'Pago aprobado y estado del pedido actualizado.',
    );
  });

  it('only offers payment review to users with payment validation permission', async () => {
    pedidosServiceMock.getPedido.mockReturnValue(of(pendingPaymentOrder));
    const fixture = await openModal();

    expect(fixture.nativeElement.textContent).not.toContain('Aprobar pago');

    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pagos.validar'],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aprobar pago');
    expect(fixture.nativeElement.textContent).toContain('Rechazar pago');
    expect(fixture.nativeElement.textContent).toContain('Ver comprobante');
  });

  it('previews the uploaded image receipt and revokes its object URL when the modal closes', async () => {
    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pagos.validar'],
    });
    pedidosServiceMock.getPedido.mockReturnValue(of(pendingPaymentOrder));
    const receipt = new Blob(['image'], { type: 'image/png' });
    pedidosServiceMock.getComprobantePago.mockReturnValue(of(receipt));
    const fixture = await openModal();

    buttonByText(fixture, 'Ver comprobante').click();
    fixture.detectChanges();

    const preview = fixture.nativeElement.querySelector(
      'img[alt="Comprobante del pago 2"]',
    ) as HTMLImageElement | null;
    expect(pedidosServiceMock.getComprobantePago).toHaveBeenCalledWith(2);
    expect(URL.createObjectURL).toHaveBeenCalledWith(receipt);
    expect(preview?.src).toBe('blob:payment-receipt');

    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:payment-receipt');
    fixture.destroy();
  });

  it('approves a reported payment and reloads the order detail', async () => {
    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pagos.validar'],
    });
    pedidosServiceMock.getPedido
      .mockReturnValueOnce(of(pendingPaymentOrder))
      .mockReturnValueOnce(of(approvedPaymentOrder));
    const fixture = await openModal();

    buttonByText(fixture, 'Aprobar pago').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Al aprobar, el pedido pasará');

    buttonByText(fixture, 'Confirmar aprobación').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pedidosServiceMock.aprobarPago).toHaveBeenCalledWith(2, { comment: null });
    expect(pedidosServiceMock.rechazarPago).not.toHaveBeenCalled();
    expect(pedidosServiceMock.getPedido).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain(
      'Pago aprobado. El pedido pasó a Pago confirmado.',
    );
  });

  it('does not ask staff to repeat an approval committed before a delivery error', async () => {
    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pagos.validar'],
    });
    pedidosServiceMock.getPedido
      .mockReturnValueOnce(of(pendingPaymentOrder))
      .mockReturnValueOnce(of(approvedPaymentOrder));
    pedidosServiceMock.aprobarPago.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 502,
            error: {
              success: false,
              error: {
                message: 'Falló la entrega digital.',
                details: { payment_status: 'aprobado' },
              },
            },
          }),
      ),
    );
    const fixture = await openModal();

    buttonByText(fixture, 'Aprobar pago').click();
    fixture.detectChanges();
    buttonByText(fixture, 'Confirmar aprobación').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pedidosServiceMock.aprobarPago).toHaveBeenCalledTimes(1);
    expect(pedidosServiceMock.getPedido).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain(
      'El pago se aprobó, pero falló el envío del correo',
    );
    expect(fixture.nativeElement.textContent).toContain('Pago confirmado');
  });

  it('rejects a reported payment with the optional review comment', async () => {
    adminUser.set({
      id: 3,
      name: 'Administradora',
      email: 'admin@example.com',
      roles: ['Administradora'],
      permissions: ['pagos.validar'],
    });
    pedidosServiceMock.getPedido
      .mockReturnValueOnce(of(pendingPaymentOrder))
      .mockReturnValueOnce(of(pendingPaymentOrder));
    const fixture = await openModal();

    buttonByText(fixture, 'Rechazar pago').click();
    fixture.detectChanges();
    const comment = fixture.nativeElement.querySelector(
      'textarea[id="payment-review-comment-2"]',
    ) as HTMLTextAreaElement;
    comment.value = 'Comprobante ilegible';
    comment.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    buttonByText(fixture, 'Confirmar rechazo').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pedidosServiceMock.rechazarPago).toHaveBeenCalledWith(2, {
      comment: 'Comprobante ilegible',
    });
    expect(pedidosServiceMock.aprobarPago).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      'Pago rechazado. El pedido permanece pendiente de pago.',
    );
  });
});

async function openModal(): Promise<ComponentFixture<OrderDetailModalComponent>> {
  const fixture = TestBed.createComponent(OrderDetailModalComponent);
  fixture.componentRef.setInput('open', true);
  fixture.componentRef.setInput('orderId', order.id);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

function buttonByText(fixture: ComponentFixture<OrderDetailModalComponent>, text: string) {
  const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
  const button = Array.from(buttons).find((element) => element.textContent?.trim() === text);
  if (!button) {
    throw new Error(`Button "${text}" was not found.`);
  }

  return button as HTMLButtonElement;
}
