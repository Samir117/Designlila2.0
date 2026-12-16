import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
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
}
