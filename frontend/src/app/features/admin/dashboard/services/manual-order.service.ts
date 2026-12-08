import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import { AdminAuthService } from '../../../../core/auth/admin-auth.service';
import {
  CatalogProduct,
  CatalogProductDetail,
  ManualOrderPayload,
  ManualOrderResult,
  ProductSearchResponse,
} from '../modelos/pedidomanual.models';

@Injectable({ providedIn: 'root' })
export class ManualOrderService {
  private readonly api = inject(ApiService);
  private readonly adminAuth = inject(AdminAuthService);

  searchProducts(query: string): Observable<CatalogProduct[]> {
    const search = encodeURIComponent(query.trim());

    return this.api
      .get<ProductSearchResponse>(`/admin/products?search=${search}&per_page=8&sort=name`)
      .pipe(map(({ items }) => items.filter((product) => Number(product.estado) === 1)));
  }

  getProduct(id: number): Observable<CatalogProductDetail> {
    return this.api.get<CatalogProductDetail>(`/admin/products/${id}`);
  }

  createManualOrder(payload: ManualOrderPayload): Observable<ManualOrderResult> {
    return this.adminAuth
      .loadCsrfToken()
      .pipe(
        switchMap((csrfToken) =>
          this.api.post<ManualOrderPayload, ManualOrderResult>('/admin/orders', payload, csrfToken),
        ),
      );
  }
}
