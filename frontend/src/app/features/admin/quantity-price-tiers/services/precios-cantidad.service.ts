import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../../core/api/api.service';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import type {
  GuardarPreciosCantidadInput,
  ProductosPrecioCantidadPaginados,
} from '../modelos/precios-cantidad.models';

@Injectable({ providedIn: 'root' })
export class PreciosCantidadService {
  private readonly api = inject(ApiService);
  private readonly adminApi = inject(AdministradorApiService);

  listar(search = '') {
    const params = new URLSearchParams({ per_page: '100' });
    const consulta = search.trim();
    if (consulta) params.set('search', consulta);

    return this.api.get<ProductosPrecioCantidadPaginados>(
      `/admin/quantity-price-tiers?${params.toString()}`,
    );
  }

  listarConReglas(page: number) {
    const params = new URLSearchParams({
      tiered_only: '1',
      page: String(page),
      per_page: '10',
    });

    return this.api.get<ProductosPrecioCantidadPaginados>(
      `/admin/quantity-price-tiers?${params.toString()}`,
    );
  }

  guardar(productoId: number, input: GuardarPreciosCantidadInput) {
    return this.adminApi.put<GuardarPreciosCantidadInput, { updated: boolean }>(
      `/admin/products/${productoId}/quantity-price-tiers`,
      input,
    );
  }

  quitar(productoId: number) {
    return this.adminApi.delete<{ deleted: boolean }>(
      `/admin/products/${productoId}/quantity-price-tiers`,
    );
  }
}
