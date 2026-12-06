import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { Dashboard } from './dashboard';
import { AdminCatalogService } from '../../data-access/admin-catalog.service';
import { AdminMetricsService } from '../../data-access/admin-metrics.service';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let getMetrics: Mock<AdminMetricsService['getMetrics']>;

  beforeEach(async () => {
    getMetrics = vi.fn<AdminMetricsService['getMetrics']>();
    getMetrics.mockReturnValue(
      of({
        orders: {
          total: 12,
          pending_payment: 1,
          paid: 2,
          preparing: 3,
          ready_to_ship: 1,
          shipped: 2,
          delivered: 2,
          cancelled: 1,
        },
        approved_payments_total: '55000.00',
        customers: 8,
        active_products: 6,
      }),
    );

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        { provide: AdminMetricsService, useValue: { getMetrics } },
        { provide: AdminCatalogService, useValue: { getProducts: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads and displays dashboard metrics only after selecting Dashboard', () => {
    fixture.detectChanges();
    expect(getMetrics).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain('Pedidos totales');

    const dashboardButton = fixture.nativeElement.querySelector(
      'app-menu-item button',
    ) as HTMLButtonElement;
    dashboardButton.click();
    fixture.detectChanges();

    expect(getMetrics).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.textContent).toContain('Pedidos totales');
    expect(fixture.nativeElement.textContent).toContain('12');
    expect(fixture.nativeElement.textContent).toContain('Productos activos');
    expect(fixture.nativeElement.textContent).toContain('Pagos aprobados');
  });

  it('uses the shared button to retry a metrics error', () => {
    const retryMetrics = vi.spyOn(component, 'retryMetrics');
    component.selectedSection.set('dashboard');
    component.metricsError.set('No se pudieron cargar las métricas.');
    fixture.detectChanges();

    const retryButton = fixture.nativeElement.querySelector(
      '.dashboard-message--error app-button button',
    ) as HTMLButtonElement;
    expect(retryButton.textContent).toContain('Reintentar');

    retryButton.click();

    expect(retryMetrics).toHaveBeenCalled();
  });
});
