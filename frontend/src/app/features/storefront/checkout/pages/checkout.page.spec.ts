import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PLATFORM_ID } from '@angular/core';
import { of } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { CarritoService } from '../../carrito/services/carrito.service';
import { TarifasEnvioPublicasService } from '../../services/tarifas-envio-publicas.service';
import { CheckoutPage } from './checkout.page';
import { CheckoutService } from '../services/checkout.service';

describe('CheckoutPage', () => {
  let fixture: ComponentFixture<CheckoutPage>;

  beforeEach(async () => {
    const rates = [
      {
        id: '08001',
        city: 'BARRANQUILLA',
        department: 'ATLÁNTICO',
        shipping_cost: '13000.00',
        rate_type: 'fixed' as const,
      },
      {
        id: '11001',
        city: 'BOGOTÁ',
        department: 'CUNDINAMARCA',
        shipping_cost: null,
        rate_type: 'carrier_quote' as const,
      },
    ];
    const item = {
      producto: {
        id: 1,
        nombre: 'Producto físico',
        tipoEntrega: 'fisico',
        descripcionCorta: null,
        sku: 'PROD-1',
      },
      variante: null,
      cantidad: 1,
      precioUnitario: '1000.00',
      subtotal: '1000.00',
      stockMaximo: 3,
    };

    await TestBed.configureTestingModule({
      imports: [CheckoutPage],
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: CarritoService,
          useValue: {
            items: vi.fn(() => [item]),
            lineas: vi.fn(() => [item]),
            subtotal: vi.fn(() => '1000.00'),
            descuentoCantidadTotal: vi.fn(() => '0.00'),
            estaVacio: vi.fn(() => false),
            totalConEnvio: vi.fn(() => '1000.00'),
            vaciar: vi.fn(),
          },
        },
        {
          provide: TarifasEnvioPublicasService,
          useValue: { listarDestinos: vi.fn(() => of(rates)) },
        },
        {
          provide: CheckoutService,
          useValue: { finalizarCheckout: vi.fn() },
        },
        {
          provide: MensajeErrorService,
          useValue: { obtener: vi.fn(() => 'Ocurrió un error.') },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutPage);
    fixture.detectChanges();
  });

  it('muestra la tarifa fija y aclara que los destinos cotizados no suman envío', () => {
    const department = fixture.nativeElement.querySelector(
      '#checkout-department',
    ) as HTMLSelectElement;
    department.value = 'ATLÁNTICO';
    department.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const city = fixture.nativeElement.querySelector('#checkout-city') as HTMLSelectElement;
    city.value = 'BARRANQUILLA';
    city.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tarifa fija para BARRANQUILLA');

    department.value = 'CUNDINAMARCA';
    department.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const quotedCity = fixture.nativeElement.querySelector('#checkout-city') as HTMLSelectElement;
    quotedCity.value = 'BOGOTÁ';
    quotedCity.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'La tarifa la define el servicio de envíos.',
    );
    expect(fixture.nativeElement.textContent).toContain(
      'El servicio de envíos definirá la tarifa. No está incluida en el total mostrado.',
    );
    expect(fixture.nativeElement.textContent).toContain('Por cotizar');
  });
});
