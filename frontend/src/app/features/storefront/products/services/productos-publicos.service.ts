import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import type {
  ConsultaCatalogoProductos,
  ProductoCatalogoPublico,
  ProductoPublico,
  ProductosPublicosPaginados,
} from '../modelos/producto-publico.models';

@Injectable({ providedIn: 'root' })
export class ProductosPublicosService {
  private readonly api = inject(ApiService);

  listarDestacados(): Observable<ProductoPublico[]> {
    return this.api
      .get<ProductosPublicosPaginados>('/products?featured=1&per_page=4')
      .pipe(map((response) => response.items));
  }

  listarParaGaleria(): Observable<ProductoPublico[]> {
    return this.api
      .get<ProductosPublicosPaginados>('/products?per_page=12')
      .pipe(
        map((response) =>
          response.items.filter((producto) => Boolean(producto.imagen?.trim())).slice(0, 4),
        ),
      );
  }

  listarCatalogo(
    consulta: ConsultaCatalogoProductos,
  ): Observable<ProductosPublicosPaginados<ProductoCatalogoPublico>> {
    const params = new URLSearchParams({
      page: String(consulta.page),
      per_page: String(consulta.perPage),
      sort: consulta.sort,
    });

    if (consulta.category) {
      params.set('category', consulta.category);
    }

    if (consulta.search) {
      params.set('search', consulta.search);
    }

    return this.api.get<ProductosPublicosPaginados<ProductoCatalogoPublico>>(
      `/products?${params.toString()}`,
    );
  }

  buscarProductos(search: string, perPage = 5): Observable<ProductoCatalogoPublico[]> {
    return this.listarCatalogo({ page: 1, perPage, sort: 'newest', search }).pipe(
      map((respuesta) => respuesta.items),
    );
  }
}
