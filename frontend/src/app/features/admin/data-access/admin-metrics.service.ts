import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { AdminMetrics } from '../modelos/metrics.model';

@Injectable({ providedIn: 'root' })
export class AdminMetricsService {
  private readonly api = inject(ApiService);

  getMetrics(): Observable<AdminMetrics> {
    return this.api.get<AdminMetrics>('admin/metrics');
  }
}
