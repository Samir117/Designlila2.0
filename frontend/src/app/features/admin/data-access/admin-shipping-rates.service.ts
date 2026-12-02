import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client.service';
import { AdminAuthService } from './admin-auth.service';

export interface ShippingRate {
  id: number;
  city: string;
  department: string;
  shipping_cost: string;
  active: number;
}

export interface ShippingRateDraft {
  city: string;
  department: string;
  shipping_cost: string;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminShippingRatesService {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AdminAuthService);

  getRates(): Observable<ShippingRate[]> {
    return this.api.get<ShippingRate[]>('admin/shipping-rates');
  }

  saveRate(draft: ShippingRateDraft, id?: number): Observable<ShippingRate> {
    const token = this.auth.token();
    return id
      ? this.api.put<ShippingRate, ShippingRateDraft>(
          `admin/shipping-rates/${id}`,
          draft,
          token,
        )
      : this.api.post<ShippingRate, ShippingRateDraft>(
          'admin/shipping-rates',
          draft,
          token,
        );
  }

  deactivateRate(id: number): Observable<{ deactivated: boolean }> {
    return this.api.delete(`admin/shipping-rates/${id}`, this.auth.token());
  }
}
