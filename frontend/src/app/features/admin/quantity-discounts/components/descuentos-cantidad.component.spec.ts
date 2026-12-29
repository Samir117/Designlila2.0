import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AppAlertService } from '../../../../shared/services/app-alert.service';
import type {
  ProductoDescuentoCantidadAdmin,
  ProductosDescuentoCantidadPaginados,
} from '../modelos/descuentos-cantidad.models';
import { DescuentosCantidadService } from '../services/descuentos-cantidad.service';
import { DescuentosCantidadComponent } from './descuentos-cantidad.component';

describe('DescuentosCantidadComponent', () => {
  let fixture: ComponentFixture<DescuentosCantidadComponent>;
  let respuesta: ProductosDescuentoCantidadPaginados;
  let api: {
    listar: ReturnType<typeof vi.fn>;
    listarConDescuento: ReturnType<typeof vi.fn>;
    guardar: ReturnType<typeof vi.fn>;
    quitar: ReturnType<typeof vi.fn>;
  };
  let alerts: { success: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    const producto: ProductoDescuentoCantidadAdmin = {
      id: 8,
      sku: 'DL-AGENDA-08',
      nombre: 'Agenda floral',
      precio: '25000.00',
      precio_oferta: null,
      tipo_entrega: 'fisico',
      descuento_cantidad: { porcentaje: '15.00', cantidad_minima: 4 },
    };
    respuesta = {
      items: [producto],
      pagination: { page: 1, per_page: 10, total: 1 },
    };
    api = {
      listar: vi.fn().mockReturnValue(of(respuesta)),
      listarConDescuento: vi.fn().mockReturnValue(of(respuesta)),
      guardar: vi.fn().mockReturnValue(of({ updated: true })),
      quitar: vi.fn(),
    };
    alerts = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DescuentosCantidadComponent],
      providers: [
        { provide: DescuentosCantidadService, useValue: api },
        { provide: AppAlertService, useValue: alerts },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DescuentosCantidadComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('lista producto, SKU, mínimo de unidades y porcentaje del descuento activo', () => {
    const tableText = fixture.nativeElement
      .querySelector('app-table')
      ?.textContent.replace(/\s+/g, ' ');

    expect(api.listarConDescuento).toHaveBeenCalledWith(1);
    expect(tableText).toContain('Agenda floral');
    expect(tableText).toContain('DL-AGENDA-08');
    expect(tableText).toContain('4');
    expect(tableText).toContain('15.00%');
  });

  it('envía la regla al guardar un producto seleccionado', async () => {
    const select = fixture.nativeElement.querySelector('app-select select') as HTMLSelectElement;
    expect(Array.from(select.options).some((option) => option.value === '8')).toBe(true);
    expect(select.disabled).toBe(false);
    select.value = '8';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(api.guardar).toHaveBeenCalledWith(8, {
      percentage: '15.00',
      minimum_quantity: 4,
    });
    expect(alerts.success).toHaveBeenCalledWith(
      'El descuento por cantidad se guardó correctamente.',
    );
  });

  it('bloquea el descuento porcentual si el producto tiene precios por cantidad', async () => {
    respuesta.items[0] = {
      ...respuesta.items[0],
      precio_por_cantidad: [
        { cantidad_desde: 1, cantidad_hasta: null, precio_unitario: '20000.00' },
      ],
    };
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('app-select select') as HTMLSelectElement;
    select.value = '8';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Este producto ya tiene precios por cantidad aplicados.',
    );
    const saveButton = Array.from(
      fixture.nativeElement.querySelectorAll('app-button button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Guardar descuento')) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);
    saveButton.click();
    expect(api.guardar).not.toHaveBeenCalled();
  });
});
