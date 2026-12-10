import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { of } from 'rxjs';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import {
  CatalogProduct,
  CatalogProductDetail,
} from '../../modelos/pedidomanual.models';
import { ManualOrderService } from '../../services/manual-order.service';
import { ManualOrderModalComponent } from './manual-order-modal.component';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

const catalogProduct: CatalogProduct = {
  id: 12,
  sku: 'CAT-12',
  nombre: 'Producto de catálogo',
  precio: '25000.00',
  precio_oferta: null,
  controlar_stock: 0,
  modo_inventario: 'simple',
  tipo_entrega: 'digital',
  in_stock: 1,
  estado: 1,
};

const orderServiceMock = {
  searchProducts: vi.fn(),
  getProduct: vi.fn(),
  createManualOrder: vi.fn(),
};

@Component({
  standalone: true,
  imports: [AppButtonComponent, ManualOrderModalComponent],
  template: `
    <app-button label="Agregar pedido" (click)="modalOpen.set(true)" />
    <app-manual-order-modal [open]="modalOpen()" (close)="modalOpen.set(false)" />
  `,
})
class ManualOrderModalHostComponent {
  readonly modalOpen = signal(false);
}

describe('ManualOrderModalComponent integration', () => {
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

    orderServiceMock.searchProducts.mockReset().mockReturnValue(of([]));
    orderServiceMock.getProduct.mockReset();
    orderServiceMock.createManualOrder.mockReset().mockReturnValue(
      of({
        reference: 'DLTEST123',
        status: 'pendiente_pago',
        total: '2500.00',
        currency: 'COP',
      }),
    );

    await TestBed.configureTestingModule({
      imports: [ManualOrderModalHostComponent],
      providers: [{ provide: ManualOrderService, useValue: orderServiceMock }],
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

  it('opens the modal when the app-button click bubbles to the host', async () => {
    const fixture = TestBed.createComponent(ManualOrderModalHostComponent);
    fixture.detectChanges();

    queryButton(fixture, 'Agregar pedido').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const dialog = fixture.nativeElement.querySelector('app-modal dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
  });

  it('searches and selects a catalog product', async () => {
    orderServiceMock.searchProducts.mockReturnValue(of([catalogProduct]));
    const fixture = await openModal();

    setInput(fixture, 'catalog-search-0', 'cat-12');
    await waitForSearch(fixture);

    expect(orderServiceMock.searchProducts).toHaveBeenCalledWith('cat-12');
    queryButton(fixture, 'Producto de catálogo').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Producto de catálogo');
    expect(fixture.nativeElement.textContent).toContain('$ 25.000');
    expect(fixture.nativeElement.querySelector('#shippingAddress')).toBeNull();
  });

  it('requests variants for catalog products that use variant inventory', async () => {
    const productWithVariants = {
      ...catalogProduct,
      modo_inventario: 'variantes',
    };
    const detail: CatalogProductDetail = {
      ...productWithVariants,
      variants: [
        {
          id: 23,
          sku: 'CAT-12-RED',
          nombre: 'Rojo',
          atributos: { color: 'Rojo' },
          precio: '27000.00',
          stock: 5,
          estado: 1,
        },
      ],
      digital_files: [],
    };
    orderServiceMock.searchProducts.mockReturnValue(of([productWithVariants]));
    orderServiceMock.getProduct.mockReturnValue(of(detail));
    const fixture = await openModal();

    setInput(fixture, 'catalog-search-0', 'catalog');
    await waitForSearch(fixture);
    queryButton(fixture, 'Producto de catálogo').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(orderServiceMock.getProduct).toHaveBeenCalledWith(12);
    expect(fixture.nativeElement.querySelector('select[id="variant-0"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Rojo (color: Rojo)');
  });

  it('shows shipping fields only when an item is physical', async () => {
    const fixture = await openModal();

    expect(
      fixture.nativeElement.querySelector('label[for="scheduledDate"]')?.textContent,
    ).toContain('Fecha de agendamiento');
    expect(
      fixture.nativeElement.querySelector('label[for="scheduledDeliveryDate"]')?.textContent,
    ).toContain('Fecha programada de entrega');

    queryButton(fixture, 'Personalizado').click();
    fixture.detectChanges();
    queryButton(fixture, 'Añadir otro artículo').click();
    fixture.detectChanges();
    lineButton(fixture, 1, 'Personalizado').click();
    fixture.detectChanges();
    setSelect(fixture, 'custom-delivery-0', 'digital');
    setSelect(fixture, 'custom-delivery-1', 'fisico');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#shippingAddress')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('label[for="shippingAddress"]')?.textContent,
    ).toContain('Dirección');
    expect(
      fixture.nativeElement.querySelector('label[for="shippingPostalCode"]')?.textContent,
    ).toContain('Código postal');

    setSelect(fixture, 'custom-delivery-1', 'digital');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#shippingAddress')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No se requiere dirección de envío');
  });

  it('submits mixed custom and catalog items in one order', async () => {
    orderServiceMock.searchProducts.mockImplementation((query: string) =>
      of(query === 'catalog' ? [catalogProduct] : []),
    );
    const fixture = await openModal();
    fillCustomerAndPayment(fixture);
    setInput(fixture, 'scheduledDate', '2026-07-14');
    setInput(fixture, 'scheduledDeliveryDate', '2026-07-15');

    setInput(fixture, 'catalog-search-0', 'Artículo especial');
    await waitForSearch(fixture);
    queryButton(fixture, 'Artículo especial').click();
    fixture.detectChanges();

    expect(
      (fixture.nativeElement.querySelector('input[id="custom-name-0"]') as HTMLInputElement).value,
    ).toBe('Artículo especial');
    setInput(fixture, 'custom-price-0', '2500');
    setSelect(fixture, 'custom-delivery-0', 'digital');
    fixture.detectChanges();

    queryButton(fixture, 'Añadir otro artículo').click();
    fixture.detectChanges();
    setInput(fixture, 'catalog-search-1', 'catalog');
    await waitForSearch(fixture);
    queryButton(fixture, 'Producto de catálogo').click();
    fixture.detectChanges();

    queryButton(fixture, 'Registrar pedido').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(orderServiceMock.createManualOrder).toHaveBeenCalledWith({
      customer: {
        name: 'Samira',
        last_name: 'Lila',
        email: 'samira@example.com',
        phone: '3001234567',
        document: null,
      },
      scheduled_date: '2026-07-14',
      scheduled_delivery_date: '2026-07-15',
      items: [
        {
          type: 'custom',
          name: 'Artículo especial',
          sku: null,
          unit_price: '2500',
          quantity: 1,
          delivery_type: 'digital',
        },
        {
          type: 'catalog',
          product_id: 12,
          quantity: 1,
        },
      ],
      payment: {
        method: 'nequi',
        transaction_reference: null,
      },
    });
    expect(fixture.nativeElement.textContent).toContain('DLTEST123');
  });

  it('shows a validation message when a custom item has no delivery type', async () => {
    const fixture = await openModal();
    queryButton(fixture, 'Personalizado').click();
    fixture.detectChanges();
    queryButton(fixture, 'Registrar pedido').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Selecciona el tipo de entrega.');
    expect(orderServiceMock.createManualOrder).not.toHaveBeenCalled();
  });
});

async function openModal() {
  const fixture = TestBed.createComponent(ManualOrderModalHostComponent);
  fixture.detectChanges();
  queryButton(fixture, 'Agregar pedido').click();
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

function queryButton(
  fixture: ComponentFixture<ManualOrderModalHostComponent>,
  label: string,
): HTMLButtonElement {
  const buttons = Array.from(
    fixture.nativeElement.querySelectorAll('button'),
  ) as HTMLButtonElement[];
  const button = buttons.find((element) => element.textContent?.includes(label));

  if (!button) {
    throw new Error(`Could not find button "${label}".`);
  }

  return button;
}

function lineButton(
  fixture: ComponentFixture<ManualOrderModalHostComponent>,
  index: number,
  label: string,
): HTMLButtonElement {
  const line = fixture.nativeElement.querySelectorAll('.manual-order-modal__line')[index] as
    HTMLElement | undefined;
  const buttons = line ? (Array.from(line.querySelectorAll('button')) as HTMLButtonElement[]) : [];
  const button = buttons.find((element) => element.textContent?.includes(label));

  if (!button) {
    throw new Error(`Could not find "${label}" in order line ${index + 1}.`);
  }

  return button;
}

function setInput(
  fixture: ComponentFixture<ManualOrderModalHostComponent>,
  id: string,
  value: string,
): void {
  const input = fixture.nativeElement.querySelector(`input[id="${id}"]`) as HTMLInputElement | null;
  if (!input) {
    throw new Error(`Could not find input "${id}".`);
  }

  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
}

function setSelect(
  fixture: ComponentFixture<ManualOrderModalHostComponent>,
  id: string,
  value: string,
): void {
  const select = fixture.nativeElement.querySelector(
    `select[id="${id}"]`,
  ) as HTMLSelectElement | null;
  if (!select) {
    throw new Error(`Could not find select "${id}".`);
  }

  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  fixture.detectChanges();
}

async function waitForSearch(
  fixture: ComponentFixture<ManualOrderModalHostComponent>,
): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  fixture.detectChanges();
  await fixture.whenStable();
}

function fillCustomerAndPayment(fixture: ComponentFixture<ManualOrderModalHostComponent>): void {
  setInput(fixture, 'name', 'Samira');
  setInput(fixture, 'lastName', 'Lila');
  setInput(fixture, 'email', 'samira@example.com');
  setInput(fixture, 'phone', '3001234567');
  setSelect(fixture, 'selectPaymentMethod', 'nequi');
}
