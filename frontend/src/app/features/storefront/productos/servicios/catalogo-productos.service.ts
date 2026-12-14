import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import type {
  ConsultaProductosPublicos,
  ProductoDetallePublico,
  ProductosPublicosPaginados,
} from '../modelos/productos.models';

@Injectable({ providedIn: 'root' })
export class CatalogoProductosService {
  private readonly api = inject(ApiService);

  listar(consulta: ConsultaProductosPublicos = {}): Observable<ProductosPublicosPaginados> {
    const params = new URLSearchParams();

    if (consulta.page !== undefined) params.set('page', String(consulta.page));
    if (consulta.perPage !== undefined) params.set('per_page', String(consulta.perPage));
    if (consulta.search?.trim()) params.set('search', consulta.search.trim());
    if (consulta.category) params.set('category', consulta.category);
    if (consulta.featured !== undefined) params.set('featured', consulta.featured ? '1' : '0');
    if (consulta.sort) params.set('sort', consulta.sort);

    const query = params.size > 0 ? `?${params.toString()}` : '';
    return this.api.get<ProductosPublicosPaginados>(`/products${query}`);
  }

  obtenerPorSlug(slug: string): Observable<ProductoDetallePublico> {
    return this.api.get<ProductoDetallePublico>(`/products/${encodeURIComponent(slug)}`);
  }
}
