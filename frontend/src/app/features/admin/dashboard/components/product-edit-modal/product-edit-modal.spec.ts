import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { CategoriasService } from '../../services/categorias.service';
import { ProductosService } from '../../services/productos.service';
import type { ProductoAdminDetalle, ProductoAdminListado } from '../../modelos/producto.models';
import { ProductEditModal } from './product-edit-modal';

describe('ProductEditModal', () => {
  let fixture: ComponentFixture<ProductEditModal>;
  let productsService: {
    getProducto: ReturnType<typeof vi.fn>;
    editarProducto: ReturnType<typeof vi.fn>;
    cambiarEstado: ReturnType<typeof vi.fn>;
  };

  const product: ProductoAdminListado = {
    id: 8,
    categoria_id: null,
    categoria: null,
    sku: 'CAM-001',
    nombre: 'Camisa',
    slug: 'camisa',
    precio: '20.00',
    precio_oferta: null,
    stock: 0,
    stock_minimo: 0,
    controlar_stock: 1,
    destacado: 0,
    modo_inventario: 'variantes',
    tipo_entrega: 'fisico',
    estado: 1,
    created_at: '2026-01-01',
    in_stock: 1,
    imagen: null,
  };

  const detail: ProductoAdminDetalle = {
    ...product,
    category_ids: [],
    descripcion: null,
    descripcion_corta: null,
    peso: null,
    meta_title: 'Camisa de lino | Design Lila',
    meta_description: 'Camisa de lino en varios colores y tallas.',
    updated_at: null,
    images: [],
    variants: [
      {
        id: 21,
        sku: 'CAM-001-M',
        nombre: 'Talla M',
        atributos: { talla: 'M', color: 'Lila' },
        precio: '22.00',
        in_stock: 4,
        stock: 4,
        stock_minimo: 1,
        estado: 1,
      },
      {
        id: 22,
        sku: 'CAM-001-S',
        nombre: 'Talla S',
        atributos: { talla: 'S' },
        precio: '22.00',
        in_stock: 2,
        stock: 2,
        stock_minimo: 1,
        estado: 0,
      },
    ],
    digital_files: [],
  };

  beforeEach(async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: vi.fn(),
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: vi.fn(),
    });

    productsService = {
      getProducto: vi.fn().mockReturnValue(of(detail)),
      editarProducto: vi.fn().mockReturnValue(of({})),
      cambiarEstado: vi.fn().mockReturnValue(of({ active: true })),
    };

    await TestBed.configureTestingModule({
      imports: [ProductEditModal],
      providers: [
        { provide: ProductosService, useValue: productsService },
        {
          provide: CategoriasService,
          useValue: { listarActivas: vi.fn().mockReturnValue(of([])) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductEditModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('producto', product);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads active variants and their attributes into the editor', () => {
    const variantFields = fixture.nativeElement.querySelectorAll(
      '.product-edit-modal__variant-list > .product-edit-modal__variant',
    ) as NodeListOf<HTMLElement>;
    const nameInput = fixture.nativeElement.querySelector(
      '#edit-variant-name-0',
    ) as HTMLInputElement | null;
    const attributeValueInput = fixture.nativeElement.querySelector(
      '#edit-variant-attribute-value-0-1',
    ) as HTMLInputElement | null;

    expect(variantFields).toHaveLength(1);
    expect(nameInput?.value).toBe('Talla M');
    expect(attributeValueInput?.value).toBe('Lila');
  });

  it('preloads attribute options and adds only missing combinations while editing', async () => {
    const tallaOptions = fixture.nativeElement.querySelector(
      '#edit-variant-dimension-values-0',
    ) as HTMLTextAreaElement | null;
    const colorOptions = fixture.nativeElement.querySelector(
      '#edit-variant-dimension-values-1',
    ) as HTMLTextAreaElement | null;
    expect(tallaOptions?.value).toBe('M');
    expect(colorOptions?.value).toBe('Lila');

    if (!tallaOptions || !colorOptions) throw new Error('Variant option fields were not rendered.');
    tallaOptions.value = 'M, S';
    tallaOptions.dispatchEvent(new Event('input', { bubbles: true }));
    colorOptions.value = 'Lila, Azul';
    colorOptions.dispatchEvent(new Event('input', { bubbles: true }));

    const generateButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Agregar combinaciones'));
    expect(generateButton).toBeDefined();
    generateButton?.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.product-edit-modal__variant-list > .product-edit-modal__variant',
      ),
    ).toHaveLength(4);
    expect(fixture.nativeElement.textContent).toContain('Se agregaron 3 variantes.');

    generateButton?.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelectorAll(
        '.product-edit-modal__variant-list > .product-edit-modal__variant',
      ),
    ).toHaveLength(4);

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    const savedVariants = productsService.editarProducto.mock.calls[0][1].variants;
    expect(savedVariants).toHaveLength(4);
    expect(savedVariants[0]).toEqual(
      expect.objectContaining({
        id: 21,
        attributes: { talla: 'M', color: 'Lila' },
      }),
    );
    expect(savedVariants.slice(1)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sku: 'CAM-001-001',
          name: 'M / Azul',
          attributes: { talla: 'M', color: 'Azul' },
          stock: 0,
        }),
        expect.objectContaining({
          sku: 'CAM-001-002',
          name: 'S / Lila',
          attributes: { talla: 'S', color: 'Lila' },
          stock: 0,
        }),
        expect.objectContaining({
          sku: 'CAM-001-003',
          name: 'S / Azul',
          attributes: { talla: 'S', color: 'Azul' },
          stock: 0,
        }),
      ]),
    );
  });

  it('loads saved meta fields and keeps them in the product update', async () => {
    const fields = Array.from(
      fixture.nativeElement.querySelectorAll('input, textarea') as NodeListOf<
        HTMLInputElement | HTMLTextAreaElement
      >,
    );
    expect(fields.find((field) => field.id === 'edit-product-meta-title')?.value).toBe(
      'Camisa de lino | Design Lila',
    );
    expect(fields.find((field) => field.id === 'edit-product-meta-description')?.value).toBe(
      'Camisa de lino en varios colores y tallas.',
    );

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(productsService.editarProducto.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        meta_title: 'Camisa de lino | Design Lila',
        meta_description: 'Camisa de lino en varios colores y tallas.',
      }),
    );
  });

  it('explains which required SEO fields are missing before saving', () => {
    const fields = Array.from(
      fixture.nativeElement.querySelectorAll('input, textarea') as NodeListOf<
        HTMLInputElement | HTMLTextAreaElement
      >,
    );
    for (const id of ['edit-product-meta-title', 'edit-product-meta-description']) {
      const field = fields.find((candidate) => candidate.id === id);
      if (!field) throw new Error(`Missing field: ${id}`);
      field.value = '   ';
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('#edit-product-meta-title-error')?.textContent,
    ).toContain('Título meta es obligatorio.');
    expect(
      fixture.nativeElement.querySelector('#edit-product-meta-description-error')?.textContent,
    ).toContain('Descripción meta es obligatorio.');
    expect(productsService.editarProducto).not.toHaveBeenCalled();
  });

  it('submits existing variant IDs with their available stock', async () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(productsService.editarProducto).toHaveBeenCalledWith(
      product.id,
      expect.objectContaining({
        variants: [
          expect.objectContaining({
            id: 21,
            sku: 'CAM-001-M',
            name: 'Talla M',
            attributes: { talla: 'M', color: 'Lila' },
            stock: 4,
          }),
        ],
      }),
    );
    expect(productsService.editarProducto.mock.calls[0][1].variants[0]).not.toHaveProperty(
      'minimum_stock',
    );
  });

  it('preserves variant stock when stock control is disabled', async () => {
    const stockControl = fixture.nativeElement.querySelector(
      '.product-edit-modal__toggles .app-toggle__switch',
    ) as HTMLButtonElement;
    stockControl.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#edit-variant-stock-0')).toBeNull();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(productsService.editarProducto.mock.calls[0][1].variants[0].stock).toBe(4);
  });
});
