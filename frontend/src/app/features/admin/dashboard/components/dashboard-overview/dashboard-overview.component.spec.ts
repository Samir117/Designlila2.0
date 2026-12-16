import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import type { MetricasDashboard, ProductoMasVendido } from '../../modelos/metricas.models';
import { MetricasService } from '../../services/metricas.service';
import { DashboardOverviewComponent } from './dashboard-overview.component';

const resumen: MetricasDashboard = {
  orders: {
    total: 12,
    pending_payment: 3,
    paid: 2,
    preparing: 1,
    ready_to_ship: 1,
    shipped: 2,
    delivered: 2,
    cancelled: 1,
  },
  approved_payments_total: '125000.00',
  customers: 8,
  active_products: 7,
  total_products: 10,
  physical_products: 8,
  digital_products: 2,
};

const productosMasVendidos: ProductoMasVendido[] = [
  { product_name: 'Agenda de flores', units_sold: 4, total_sold: '78000.00' },
];

describe('DashboardOverviewComponent', () => {
  let fixture: ComponentFixture<DashboardOverviewComponent>;
  const metricasServiceMock = {
    getResumen: vi.fn(),
    getProductosMasVendidos: vi.fn(),
  };

  beforeEach(async () => {
    metricasServiceMock.getResumen.mockReset().mockReturnValue(of(resumen));
    metricasServiceMock.getProductosMasVendidos
      .mockReset()
      .mockReturnValue(of(productosMasVendidos));

    await TestBed.configureTestingModule({
      imports: [DashboardOverviewComponent],
      providers: [
        { provide: MetricasService, useValue: metricasServiceMock },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardOverviewComponent);
    fixture.detectChanges();
  });

  it('carga y muestra las métricas principales y los productos más vendidos', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(metricasServiceMock.getResumen).toHaveBeenCalledOnce();
    expect(metricasServiceMock.getProductosMasVendidos).toHaveBeenCalledOnce();
    expect(texto).toContain('Pagos aprobados');
    expect(texto).toContain('125.000');
    expect(texto).toContain('Pendientes de pago');
    expect(texto).toContain('12');
    expect(texto).toContain('Agenda de flores');
    expect(texto).toContain('4 unidades vendidas');
    expect(texto).toContain('incluyen activos e inactivos');
  });

  it('explica cuándo aún no hay productos vendidos para mostrar', () => {
    fixture.destroy();
    metricasServiceMock.getProductosMasVendidos.mockReturnValueOnce(of([]));
    fixture = TestBed.createComponent(DashboardOverviewComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Aún no hay ventas confirmadas para generar este ranking.',
    );
  });
});
