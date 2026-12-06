import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';

export interface AdminMetrics {
  orders: {
    total: number;
    pending_payment: number;
    paid: number;
    preparing: number;
    ready_to_ship: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  approved_payments_total: string;
  customers: number;
  active_products: number;
}

@Injectable({ providedIn: 'root' })
export class AdminMetricsService {
  private readonly api = inject(ApiService);

  getMetrics(): Observable<AdminMetrics> {
    return this.api.get<AdminMetrics>('admin/metrics');
  }
}
