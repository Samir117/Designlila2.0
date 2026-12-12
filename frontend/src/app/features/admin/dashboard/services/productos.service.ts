import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import type {
  ProductoCreacion,
  ProductoAdminDetalle,
  ProductoGuardado,
  ProductosPaginados,
  MetricasProductos,
} from '../modelos/producto.models';
import { ApiService } from '../../../../core/api/api.service';
@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly adminApi = inject(AdministradorApiService);
  private readonly api = inject(ApiService);

  private readonly endpoint = '/admin/products';

  crearProducto(producto: ProductoCreacion): Observable<ProductoGuardado> {
    return this.adminApi.post<ProductoCreacion, ProductoGuardado>(this.endpoint, producto);
  }

  getProductos(search = ''): Observable<ProductosPaginados> {
    const params = new URLSearchParams({ per_page: '100' });
    const query = search.trim();
    if (query) {
      params.set('search', query);
    }

    return this.api.get<ProductosPaginados>(`${this.endpoint}?${params.toString()}`);
  }

  getProducto(id: number): Observable<ProductoAdminDetalle> {
    return this.api.get<ProductoAdminDetalle>(`${this.endpoint}/${id}`);
  }

  editarProducto(id: number, producto: ProductoCreacion): Observable<ProductoGuardado> {
    return this.adminApi.put<ProductoCreacion, ProductoGuardado>(
      `${this.endpoint}/${id}`,
      producto,
    );
  }

  cambiarEstado(id: number, active: boolean): Observable<{ active: boolean }> {
    return this.adminApi.patch<{ active: boolean }, { active: boolean }>(
      `${this.endpoint}/${id}/status`,
      { active },
    );
  }

  getMetricas(): Observable<MetricasProductos> {
    return this.api.get<MetricasProductos>('/admin/metrics');
  }
}
