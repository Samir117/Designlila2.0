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
    descripcion: null,
    descripcion_corta: null,
    peso: null,
    meta_title: null,
    meta_description: null,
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
      '.product-edit-modal__variant',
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

  it('submits existing variant IDs without changing their inventory stock', async () => {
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
            minimum_stock: 1,
          }),
        ],
      }),
    );
    expect(productsService.editarProducto.mock.calls[0][1].variants[0]).not.toHaveProperty('stock');
  });

  it('hides minimum-stock fields and clears thresholds when stock control is disabled', async () => {
    const stockControl = fixture.nativeElement.querySelector(
      '.product-edit-modal__toggles .app-toggle__switch',
    ) as HTMLButtonElement;
    stockControl.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#edit-variant-minimum-stock-0')).toBeNull();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(productsService.editarProducto.mock.calls[0][1].variants[0].minimum_stock).toBe(0);
  });
});
