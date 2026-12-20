import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../../core/api/api.service';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import type {
  GuardarDescuentoCantidadInput,
  ProductosDescuentoCantidadPaginados,
} from '../modelos/descuentos-cantidad.models';

@Injectable({ providedIn: 'root' })
export class DescuentosCantidadService {
  private readonly api = inject(ApiService);
  private readonly adminApi = inject(AdministradorApiService);

  listar(search = '') {
    const params = new URLSearchParams({ per_page: '100' });
    const consulta = search.trim();
    if (consulta) params.set('search', consulta);

    return this.api.get<ProductosDescuentoCantidadPaginados>(
      `/admin/quantity-discounts?${params.toString()}`,
    );
  }

  listarConDescuento(page: number) {
    const params = new URLSearchParams({
      discounted_only: '1',
      page: String(page),
      per_page: '10',
    });

    return this.api.get<ProductosDescuentoCantidadPaginados>(
      `/admin/quantity-discounts?${params.toString()}`,
    );
  }

  guardar(productoId: number, input: GuardarDescuentoCantidadInput) {
    return this.adminApi.put<GuardarDescuentoCantidadInput, { updated: boolean }>(
      `/admin/products/${productoId}/quantity-discount`,
      input,
    );
  }

  quitar(productoId: number) {
    return this.adminApi.delete<{ deleted: boolean }>(
      `/admin/products/${productoId}/quantity-discount`,
    );
  }
}
