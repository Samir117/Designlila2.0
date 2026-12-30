import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CategoriasService } from '../../services/categorias.service';
import { ImagenService } from '../../services/imagen.service';
import { ProductosService } from '../../services/productos.service';
import { NuevoProductoModal } from './nuevo-producto-modal';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

describe('NuevoProductoModal', () => {
  let component: NuevoProductoModal;
  let fixture: ComponentFixture<NuevoProductoModal>;
  let productsService: { crearProducto: ReturnType<typeof vi.fn> };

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

    productsService = { crearProducto: vi.fn().mockReturnValue(of({})) };

    await TestBed.configureTestingModule({
      imports: [NuevoProductoModal],
      providers: [
        {
          provide: CategoriasService,
          useValue: { listarActivas: vi.fn().mockReturnValue(of([])) },
        },
        { provide: ImagenService, useValue: { subirImagenes: vi.fn().mockReturnValue(of([])) } },
        { provide: ProductosService, useValue: productsService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NuevoProductoModal);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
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

  it('creates', () => {
    expect(component).toBeTruthy();
  });

  it('shows the minimum stock field only while stock control is enabled', () => {
    const stockControl = fixture.nativeElement.querySelector(
      '.nuevo-producto__grid app-toggle .app-toggle__switch',
    ) as HTMLButtonElement;

    expect(fixture.nativeElement.querySelector('#product-stock')).not.toBeNull();
    stockControl.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#product-stock')).toBeNull();
    expect(stockControl.isConnected).toBe(true);

    stockControl.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#product-stock')).not.toBeNull();
  });

  it('marks SEO fields required and explains when they are missing', () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#product-meta-title-error')?.textContent).toContain(
      'Título meta es obligatorio.',
    );
    expect(
      fixture.nativeElement.querySelector('#product-meta-description-error')?.textContent,
    ).toContain('Descripción meta es obligatorio.');
    expect(productsService.crearProducto).not.toHaveBeenCalled();
  });

  it('generates the full product of material and size options without duplicating combinations', () => {
    const getField = (id: string) =>
      Array.from(
        fixture.nativeElement.querySelectorAll('input, textarea') as NodeListOf<
          HTMLInputElement | HTMLTextAreaElement
        >,
      ).find((field) => field.id === id);
    const setValue = (id: string, value: string) => {
      const field = getField(id);
      expect(field).toBeDefined();
      field!.value = value;
      field!.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };

    const inventoryMode = Array.from(
      fixture.nativeElement.querySelectorAll('select') as NodeListOf<HTMLSelectElement>,
    ).find((field) => field.id === 'product-inventory-mode')!;
    inventoryMode.value = 'variantes';
    inventoryMode.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    setValue('product-sku', 'BOL-001');
    setValue('variant-dimension-values-0', 'Lino, Algodón, Denim, Seda, Lana');
    setValue('variant-dimension-values-1', 'XS, S, M, L, XL, XXL, 3XL, 4XL, 5XL, 6XL');

    const generateButton = fixture.nativeElement.querySelector(
      '.nuevo-producto__variant-builder-actions .app-button--outline',
    ) as HTMLButtonElement;
    generateButton.click();
    fixture.detectChanges();

    const variants = fixture.nativeElement.querySelectorAll('.nuevo-producto__variant');
    expect(variants).toHaveLength(50);
    expect(getField('variant-sku-0')?.value).toBe('BOL-001-001');
    expect(getField('variant-attribute-value-0-0')?.value).toBe('Lino');
    expect(getField('variant-attribute-value-0-1')?.value).toBe('XS');

    generateButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.nuevo-producto__variant')).toHaveLength(50);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Todas esas combinaciones ya están en la lista.',
    );

    setValue('product-name', 'Bolso');
    setValue('product-slug', 'bolso');
    setValue('product-price', '50000');
    setValue('product-meta-title', 'Bolso de lino');
    setValue('product-meta-description', 'Bolso de lino hecho a mano.');
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(productsService.crearProducto).toHaveBeenCalledWith(
      expect.objectContaining({
        variants: expect.arrayContaining([
          expect.objectContaining({
            sku: 'BOL-001-001',
            name: 'Lino / XS',
            attributes: { Material: 'Lino', Talla: 'XS' },
          }),
        ]),
      }),
    );
    expect(productsService.crearProducto.mock.calls[0][0].variants).toHaveLength(50);
  }, 15000);

  it('rejects a generated matrix that exceeds the API limit of 100 variants', () => {
    const setValue = (id: string, value: string) => {
      const field = Array.from(
        fixture.nativeElement.querySelectorAll('input, textarea') as NodeListOf<
          HTMLInputElement | HTMLTextAreaElement
        >,
      ).find((candidate) => candidate.id === id);
      expect(field).toBeDefined();
      field!.value = value;
      field!.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };

    const inventoryMode = Array.from(
      fixture.nativeElement.querySelectorAll('select') as NodeListOf<HTMLSelectElement>,
    ).find((field) => field.id === 'product-inventory-mode')!;
    inventoryMode.value = 'variantes';
    inventoryMode.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    setValue('product-sku', 'BOL-001');
    setValue('variant-dimension-values-0', 'A, B, C, D, E, F, G, H, I, J, K');
    setValue('variant-dimension-values-1', '1, 2, 3, 4, 5, 6, 7, 8, 9, 10');

    const generateButton = fixture.nativeElement.querySelector(
      '.nuevo-producto__variant-builder-actions .app-button--outline',
    ) as HTMLButtonElement;
    generateButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.nuevo-producto__variant')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'supera el límite de 100 variantes',
    );
  });
});
