import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import {
  CatalogCategory,
  CatalogProduct,
  ProductListResponse,
} from '../../catalog/data-access/catalog.models';
import { AdminAuthService } from './admin-auth.service';
import { CategoryDraft, ProductDraft } from '../modelos/catalog.model';


@Injectable({ providedIn: 'root' })
export class AdminCatalogService {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AdminAuthService);

  getProducts(page = 1, search = ''): Observable<ProductListResponse> {
    const query = new URLSearchParams({ page: String(page), per_page: '100' });
    if (search.trim()) query.set('search', search.trim());
    return this.api.get<ProductListResponse>(`admin/products?${query}`);
  }

  getProduct(id: number): Observable<CatalogProduct> {
    return this.api.get<CatalogProduct>(`admin/products/${id}`);
  }

  saveProduct(
    draft: ProductDraft,
    id?: number,
  ): Observable<CatalogProduct> {
    const token = this.auth.token();
    return id
      ? this.api.put<CatalogProduct, ProductDraft>(
          `admin/products/${id}`,
          draft,
          token,
        )
      : this.api.post<CatalogProduct, ProductDraft>(
          'admin/products',
          draft,
          token,
        );
  }

  deactivateProduct(id: number): Observable<{ deactivated: boolean }> {
    return this.api.delete(`admin/products/${id}`, this.auth.token());
  }

  getCategories(): Observable<CatalogCategory[]> {
    return this.api.get<CatalogCategory[]>('admin/categories');
  }

  saveCategory(
    draft: CategoryDraft,
    id?: number,
  ): Observable<CatalogCategory> {
    const token = this.auth.token();
    return id
      ? this.api.put<CatalogCategory, CategoryDraft>(
          `admin/categories/${id}`,
          draft,
          token,
        )
      : this.api.post<CatalogCategory, CategoryDraft>(
          'admin/categories',
          draft,
          token,
        );
  }

  deactivateCategory(id: number): Observable<{ deactivated: boolean }> {
    return this.api.delete(`admin/categories/${id}`, this.auth.token());
  }
}
