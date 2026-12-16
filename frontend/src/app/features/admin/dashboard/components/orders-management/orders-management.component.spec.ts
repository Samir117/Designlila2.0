import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { AdminAuthService } from '../../../../../core/auth/admin-auth.service';
import type { AdminUser } from '../../../../../core/auth/admin-user.model';
import type { PedidoDetalle, PedidoListado } from '../../modelos/pedidos.models';
import { ManualOrderService } from '../../services/manual-order.service';
import { PedidosService } from '../../services/pedidos.service';
import { OrdersManagementComponent } from './orders-management.component';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

const listedOrder: PedidoListado = {
  id: 25,
  referencia: 'DL-ORDER-25',
  nombre_cliente: 'María Diseño',
  email_cliente: 'maria@example.com',
  estado: 'pago_confirmado',
  requiere_envio: 1,
  origen: 'web',
  registrado_por: null,
  registrado_por_nombre: null,
  metodo_pago: 'transferencia',
  subtotal: '125000.00',
  costo_envio: '12000.00',
  envio_por_cotizar: 0,
  descuento: '5000.00',
  total: '132000.00',
  created_at: '2026-12-09T15:00:00',
  scheduled_date: null,
  scheduled_delivery_date: null,
  categoria: null,
  productos: 'Vestido violeta',
  cantidad: 2,
};

const orderDetail: PedidoDetalle = {
  id: listedOrder.id,
  referencia: listedOrder.referencia,
  cliente_id: 16,
  nombre_cliente: listedOrder.nombre_cliente,
  email_cliente: listedOrder.email_cliente,
  telefono_cliente: '3001234567',
  nombre_receptor_envio: 'María Diseño',
  direccion_envio: 'Calle 10 # 20-30',
  complemento_envio: null,
  ciudad_envio: 'Bogotá',
  departamento_envio: 'Cundinamarca',
  codigo_postal_envio: null,
  pais_envio: 'Colombia',
  subtotal: listedOrder.subtotal,
  costo_envio: listedOrder.costo_envio,
  envio_por_cotizar: listedOrder.envio_por_cotizar,
  descuento: listedOrder.descuento,
  total: listedOrder.total,
  estado: listedOrder.estado,
  requiere_envio: 1,
  origen: 'web',
  registrado_por: null,
  registrado_por_nombre: null,
  scheduled_date: null,
  scheduled_delivery_date: null,
  created_at: listedOrder.created_at,
  updated_at: null,
  items: [],
  payments: [],
  history: [],
  shipping: null,
  digital_downloads: [],
};

const pedidosServiceMock = {
  getPedidos: vi.fn(),
  getPedido: vi.fn(),
  cambiarEstado: vi.fn(),
  cambiarEstadoEnvio: vi.fn(),
};

const manualOrderServiceMock = {
  searchProducts: vi.fn(),
  getProduct: vi.fn(),
  createManualOrder: vi.fn(),
};

const adminUser = signal<AdminUser | null>(null);

describe('OrdersManagementComponent', () => {
  beforeEach(async () => {
    originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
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

    adminUser.set(null);
    pedidosServiceMock.getPedidos.mockReset().mockReturnValue(
      of({
        items: [listedOrder],
        pagination: { page: 1, per_page: 25, total: 1 },
      }),
    );
    pedidosServiceMock.getPedido.mockReset().mockReturnValue(of(orderDetail));
    pedidosServiceMock.cambiarEstado.mockReset();
    pedidosServiceMock.cambiarEstadoEnvio.mockReset();
    manualOrderServiceMock.searchProducts.mockReset().mockReturnValue(of([]));
    manualOrderServiceMock.getProduct.mockReset();
    manualOrderServiceMock.createManualOrder.mockReset();

    await TestBed.configureTestingModule({
      imports: [OrdersManagementComponent],
      providers: [
        { provide: AdminAuthService, useValue: { user: adminUser.asReadonly() } },
        { provide: PedidosService, useValue: pedidosServiceMock },
        { provide: ManualOrderService, useValue: manualOrderServiceMock },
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
  });

  it('opens the selected order details without opening the manual-order modal', async () => {
    const fixture = TestBed.createComponent(OrdersManagementComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const eyeButton = fixture.nativeElement.querySelector(
      'button[aria-label="Ver detalles del pedido DL-ORDER-25"]',
    ) as HTMLButtonElement | null;
    expect(eyeButton).not.toBeNull();
    eyeButton?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const detailDialog = fixture.nativeElement.querySelector(
      'app-order-detail-modal dialog',
    ) as HTMLDialogElement;
    const manualOrderDialog = fixture.nativeElement.querySelector(
      'app-manual-order-modal dialog',
    ) as HTMLDialogElement;

    expect(pedidosServiceMock.getPedido).toHaveBeenCalledWith(listedOrder.id);
    expect(detailDialog.open).toBe(true);
    expect(manualOrderDialog.open).toBe(false);
  });

  it('filters orders by search text and status', async () => {
    const fixture = TestBed.createComponent(OrdersManagementComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const searchInput = fixture.nativeElement.querySelector(
      '.pedidos-header input',
    ) as HTMLInputElement;
    searchInput.value = ' DL-ORDER-25 ';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(pedidosServiceMock.getPedidos).toHaveBeenLastCalledWith('DL-ORDER-25', null);

    const statusSelect = fixture.nativeElement.querySelector(
      '.pedidos-header select',
    ) as HTMLSelectElement;
    statusSelect.value = 'pago_confirmado';
    statusSelect.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(pedidosServiceMock.getPedidos).toHaveBeenLastCalledWith(
      'DL-ORDER-25',
      'pago_confirmado',
    );
  });
});
