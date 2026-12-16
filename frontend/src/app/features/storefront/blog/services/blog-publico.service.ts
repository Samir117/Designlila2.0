import { Injectable, inject } from '@angular/core';
import { firstValueFrom, map, Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import type {
  BlogArticuloPublico,
  BlogPublicoPaginado,
  BlogResumenPublico,
} from '../modelos/blog-publico.models';

@Injectable({ providedIn: 'root' })
export class BlogPublicoService {
  private readonly api = inject(ApiService);

  listarPublicados(page = 1, perPage = 20): Observable<BlogResumenPublico[]> {
    return this.api
      .get<BlogPublicoPaginado>(`/blog?page=${page}&per_page=${perPage}`)
      .pipe(map((respuesta) => respuesta.items));
  }

  obtenerPorSlug(slug: string): Observable<BlogArticuloPublico> {
    return this.api.get<BlogArticuloPublico>(`/blog/${encodeURIComponent(slug)}`);
  }

  async listarSlugsPublicados(): Promise<string[]> {
    const perPage = 100;
    const primeraPagina = await firstValueFrom(
      this.api.get<BlogPublicoPaginado>(`/blog?page=1&per_page=${perPage}`),
    );
    const { total, per_page: paginasPorPagina } = primeraPagina.pagination;
    if (
      !Number.isSafeInteger(total) ||
      total < 0 ||
      !Number.isSafeInteger(paginasPorPagina) ||
      paginasPorPagina < 1
    ) {
      throw new Error(
        'La API devolvió datos de paginación inválidos para los artículos publicados.',
      );
    }

    const paginas = [primeraPagina];
    const totalPaginas = Math.ceil(total / paginasPorPagina);
    for (let pagina = 2; pagina <= totalPaginas; pagina += 1) {
      paginas.push(
        await firstValueFrom(
          this.api.get<BlogPublicoPaginado>(`/blog?page=${pagina}&per_page=${perPage}`),
        ),
      );
    }

    return [
      ...new Set(
        paginas.flatMap((pagina) =>
          pagina.items.map((articulo) => articulo.slug.trim()).filter(Boolean),
        ),
      ),
    ];
  }
}
