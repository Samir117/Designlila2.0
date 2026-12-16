import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import type { MetricasDashboard, ProductoMasVendido } from '../modelos/metricas.models';

@Injectable({ providedIn: 'root' })
export class MetricasService {
  private readonly api = inject(ApiService);

  getResumen(): Observable<MetricasDashboard> {
    return this.api.get<MetricasDashboard>('/admin/metrics');
  }

  getProductosMasVendidos(): Observable<ProductoMasVendido[]> {
    return this.api.get<ProductoMasVendido[]>('/admin/metrics/top-products');
  }
}
