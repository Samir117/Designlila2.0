import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { AdminAuthService } from './admin-auth.service';
import { ShippingRate, ShippingRateDraft } from '../modelos/shipping.model';


@Injectable({ providedIn: 'root' })
export class AdminShippingRatesService {
  private readonly api = inject(ApiService);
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
