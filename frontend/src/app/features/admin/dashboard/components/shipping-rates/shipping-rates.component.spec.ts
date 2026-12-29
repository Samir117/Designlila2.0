import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { TarifasEnvioService } from '../../services/tarifasEnvio.service';
import { ShippingRatesComponent } from './shipping-rates.component';

describe('ShippingRatesComponent', () => {
  let fixture: ComponentFixture<ShippingRatesComponent>;
  let tarifasService: {
    crear: ReturnType<typeof vi.fn>;
    listar: ReturnType<typeof vi.fn>;
    cambiarEstado: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    tarifasService = {
      crear: vi.fn().mockReturnValue(of({})),
      listar: vi.fn().mockReturnValue(of([])),
      cambiarEstado: vi.fn().mockReturnValue(of({})),
    };

    await TestBed.configureTestingModule({
      imports: [ShippingRatesComponent],
      providers: [
        { provide: TarifasEnvioService, useValue: tarifasService },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ShippingRatesComponent);
    fixture.detectChanges();
  });

  it('shows required-field messages when submitting an empty shipping rate', () => {
    const submitButton = fixture.nativeElement.querySelector(
      '.tarifas-header app-button button',
    ) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(false);
    submitButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#city-error')?.textContent).toContain(
      'Ciudad es obligatorio.',
    );
    expect(fixture.nativeElement.querySelector('#department-error')?.textContent).toContain(
      'Departamento es obligatorio.',
    );
    expect(fixture.nativeElement.querySelector('#shipping_cost-error')?.textContent).toContain(
      'Costo de Envio es obligatorio.',
    );
    expect(tarifasService.crear).not.toHaveBeenCalled();
  });
});
