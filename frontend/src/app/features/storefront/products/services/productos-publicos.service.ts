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
    const categoryQuery = consulta.category
      ? `&category=${encodeURIComponent(consulta.category)}`
      : '';

    return this.api.get<ProductosPublicosPaginados<ProductoCatalogoPublico>>(
      `/products?page=${consulta.page}&per_page=${consulta.perPage}&sort=${consulta.sort}${categoryQuery}`,
    );
  }
}
