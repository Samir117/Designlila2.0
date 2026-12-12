import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import type { ProductoAdminListado } from '../../modelos/producto.models';
import { CategoriasService } from '../../services/categorias.service';
import { ProductosService } from '../../services/productos.service';
import { AppAlertService } from '../../../../../shared/services/app-alert.service';
import { ProductsManagementComponent } from './products-management.component';

const product: ProductoAdminListado = {
  id: 1,
  categoria_id: null,
  categoria: null,
  sku: 'CAM-001',
  nombre: 'Camisa Lila',
  slug: 'camisa-lila',
  precio: '20.00',
  precio_oferta: null,
  stock: 5,
  stock_minimo: 0,
  controlar_stock: 1,
  destacado: 0,
  modo_inventario: 'simple',
  tipo_entrega: 'fisico',
  estado: 1,
  created_at: '2026-01-01',
  in_stock: 1,
  imagen: null,
};

describe('ProductsManagementComponent', () => {
  let fixture: ComponentFixture<ProductsManagementComponent>;
  const productosServiceMock = {
    getProductos: vi.fn(),
    getMetricas: vi.fn(),
  };

  beforeEach(async () => {
    productosServiceMock.getProductos.mockReset().mockReturnValue(
      of({
        items: [product],
        pagination: { page: 1, per_page: 100, total: 1 },
      }),
    );
    productosServiceMock.getMetricas
      .mockReset()
      .mockReturnValue(
        of({ total_products: 1, active_products: 1, physical_products: 1, digital_products: 0 }),
      );

    await TestBed.configureTestingModule({
      imports: [ProductsManagementComponent],
      providers: [
        { provide: ProductosService, useValue: productosServiceMock },
        {
          provide: CategoriasService,
          useValue: { listarActivas: vi.fn().mockReturnValue(of([])) },
        },
        { provide: AppAlertService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductsManagementComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('sends the entered search to the product API after the typing pause', async () => {
    const input = fixture.nativeElement.querySelector(
      '.contenedor-search input',
    ) as HTMLInputElement;
    input.value = ' camisa ';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    await new Promise((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(productosServiceMock.getProductos).toHaveBeenLastCalledWith('camisa');
  });
});
