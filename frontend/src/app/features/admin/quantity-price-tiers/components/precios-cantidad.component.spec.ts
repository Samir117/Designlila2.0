import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AppAlertService } from '../../../../shared/services/app-alert.service';
import type {
  ProductoPrecioCantidadAdmin,
  ProductosPrecioCantidadPaginados,
} from '../modelos/precios-cantidad.models';
import { PreciosCantidadService } from '../services/precios-cantidad.service';
import { PreciosCantidadComponent } from './precios-cantidad.component';

describe('PreciosCantidadComponent', () => {
  let fixture: ComponentFixture<PreciosCantidadComponent>;
  let respuesta: ProductosPrecioCantidadPaginados;
  let api: {
    listar: ReturnType<typeof vi.fn>;
    listarConReglas: ReturnType<typeof vi.fn>;
    guardar: ReturnType<typeof vi.fn>;
    quitar: ReturnType<typeof vi.fn>;
  };
  let alerts: { success: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    respuesta = {
      items: [crearProducto()],
      pagination: { page: 1, per_page: 10, total: 1 },
    };
    api = {
      listar: vi.fn().mockReturnValue(of(respuesta)),
      listarConReglas: vi.fn().mockReturnValue(of(respuesta)),
      guardar: vi.fn().mockReturnValue(of({ updated: true })),
      quitar: vi.fn().mockReturnValue(of({ deleted: true })),
    };
    alerts = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PreciosCantidadComponent],
      providers: [
        { provide: PreciosCantidadService, useValue: api },
        { provide: AppAlertService, useValue: alerts },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PreciosCantidadComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('guarda tramos consecutivos y un último tramo sin límite', async () => {
    respuesta.items[0] = crearProducto({ precio_por_cantidad: [] });
    seleccionarProducto();
    escribir('tier-quantity-to-0', '11');
    escribir('tier-unit-price-0', '4000');
    fixture.detectChanges();

    const addButton = Array.from(
      fixture.nativeElement.querySelectorAll('app-button button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Agregar tramo')) as HTMLButtonElement;
    expect(addButton.disabled).toBe(false);
    addButton.click();
    fixture.detectChanges();

    escribir('tier-quantity-to-1', '99');
    escribir('tier-unit-price-1', '2500');
    fixture.detectChanges();
    const addLastButton = Array.from(
      fixture.nativeElement.querySelectorAll('app-button button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Agregar tramo')) as HTMLButtonElement;
    addLastButton.click();
    fixture.detectChanges();
    escribir('tier-unit-price-2', '2200');

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(api.guardar).toHaveBeenCalledWith(8, {
      tiers: [
        { quantity_from: 1, quantity_to: 11, unit_price: '4000' },
        { quantity_from: 12, quantity_to: 99, unit_price: '2500' },
        { quantity_from: 100, quantity_to: null, unit_price: '2200' },
      ],
    });
    expect(alerts.success).toHaveBeenCalledWith(
      'Los precios por cantidad se guardaron correctamente.',
    );
  });

  it('bloquea los precios por tramo si el producto tiene un descuento porcentual', () => {
    respuesta.items[0] = crearProducto({
      descuento_cantidad: { porcentaje: '10.00', cantidad_minima: 2 },
    });
    fixture.detectChanges();
    seleccionarProducto();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Este producto ya tiene un descuento por porcentaje aplicado.',
    );
    const saveButton = Array.from(
      fixture.nativeElement.querySelectorAll('app-button button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Guardar precios')) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);
  });

  it('muestra los tramos activos en la tabla administrativa', () => {
    const tableText = fixture.nativeElement
      .querySelector('app-table')
      ?.textContent.replace(/\s+/g, ' ');

    expect(tableText).toContain('Agenda floral');
    expect(tableText).toContain('DL-AGENDA-08');
    expect(tableText).toContain('1–11');
    expect(tableText).toContain('4.000');
    expect(tableText).toContain('12 o más');
  });

  function seleccionarProducto(): void {
    const select = fixture.nativeElement.querySelector('app-select select') as HTMLSelectElement;
    select.value = '8';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
  }

  function escribir(id: string, value: string): void {
    const input = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
});

function crearProducto(
  overrides: Partial<ProductoPrecioCantidadAdmin> = {},
): ProductoPrecioCantidadAdmin {
  return {
    id: 8,
    sku: 'DL-AGENDA-08',
    nombre: 'Agenda floral',
    precio: '4500.00',
    precio_oferta: null,
    tipo_entrega: 'fisico',
    descuento_cantidad: null,
    precio_por_cantidad: [
      { cantidad_desde: 1, cantidad_hasta: 11, precio_unitario: '4000.00' },
      { cantidad_desde: 12, cantidad_hasta: null, precio_unitario: '2500.00' },
    ],
    ...overrides,
  };
}
