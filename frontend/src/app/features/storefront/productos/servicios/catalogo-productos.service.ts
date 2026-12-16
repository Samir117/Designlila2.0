import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { firstValueFrom } from 'rxjs';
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

  async listarSlugsPublicos(): Promise<string[]> {
    const perPage = 100;
    const primeraPagina = await firstValueFrom(this.listar({ page: 1, perPage, sort: 'newest' }));
    const { total, per_page: paginasPorPagina } = primeraPagina.pagination;
    if (
      !Number.isSafeInteger(total) ||
      total < 0 ||
      !Number.isSafeInteger(paginasPorPagina) ||
      paginasPorPagina < 1
    ) {
      throw new Error(
        'La API devolvió datos de paginación inválidos para los productos publicados.',
      );
    }

    const paginas = [primeraPagina];
    const totalPaginas = Math.ceil(total / paginasPorPagina);
    for (let pagina = 2; pagina <= totalPaginas; pagina += 1) {
      paginas.push(await firstValueFrom(this.listar({ page: pagina, perPage, sort: 'newest' })));
    }

    return [
      ...new Set(
        paginas.flatMap((pagina) =>
          pagina.items.map((producto) => producto.slug.trim()).filter(Boolean),
        ),
      ),
    ];
  }
}
