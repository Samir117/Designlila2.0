import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { Dashboard } from './dashboard';
import { AdminMetricsService } from '../../data-access/admin-metrics.service';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let metricsService: jasmine.SpyObj<AdminMetricsService>;

  beforeEach(async () => {
    metricsService = jasmine.createSpyObj<AdminMetricsService>('AdminMetricsService', [
      'getMetrics',
    ]);
    metricsService.getMetrics.and.returnValue(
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
      providers: [{ provide: AdminMetricsService, useValue: metricsService }],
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
    expect(metricsService.getMetrics).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain('Pedidos totales');

    const dashboardButton = fixture.nativeElement.querySelector(
      'app-menu-item button',
    ) as HTMLButtonElement;
    dashboardButton.click();
    fixture.detectChanges();

    expect(metricsService.getMetrics).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.textContent).toContain('Pedidos totales');
    expect(fixture.nativeElement.textContent).toContain('12');
    expect(fixture.nativeElement.textContent).toContain('Productos activos');
    expect(fixture.nativeElement.textContent).toContain('Pagos aprobados');
  });
});
