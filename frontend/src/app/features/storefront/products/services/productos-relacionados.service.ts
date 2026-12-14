import { Injectable, inject } from '@angular/core';
import { map, Observable, of, switchMap } from 'rxjs';
import { CategoriasPublicasService } from '../../categories/services/categorias-publicas.service';
import type { ProductoCatalogoPublico } from '../modelos/producto-publico.models';
import { ProductosPublicosService } from './productos-publicos.service';

@Injectable({ providedIn: 'root' })
export class ProductosRelacionadosService {
  private readonly categorias = inject(CategoriasPublicasService);
  private readonly productos = inject(ProductosPublicosService);

  listar(categoriaId: number | null, productoId: number): Observable<ProductoCatalogoPublico[]> {
    if (categoriaId === null) return of([]);

    return this.categorias.listarActivas().pipe(
      map((categorias) => categorias.find((item) => item.id === categoriaId) ?? null),
      switchMap((categoria) => {
        if (!categoria) return of([]);

        return this.productos
          .listarCatalogo({
            page: 1,
            perPage: 100,
            sort: 'newest',
            category: categoria.slug,
          })
          .pipe(
            map((productos) =>
              productos.items.filter((producto) => producto.id !== productoId).slice(0, 4),
            ),
          );
      }),
    );
  }
}
