import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import { ApiService } from '../../../../core/api/api.service';
import type {
  ArticuloBlogAdminDetalle,
  ArticuloBlogInput,
  ArticulosBlogAdminPaginados,
  EstadoArticuloBlog,
} from '../modelos/blog-admin.models';

@Injectable({ providedIn: 'root' })
export class BlogAdminService {
  private readonly adminApi = inject(AdministradorApiService);
  private readonly api = inject(ApiService);
  private readonly endpoint = '/admin/blog';

  listar(
    pagina: number,
    porPagina: number,
    busqueda: string,
    estado: EstadoArticuloBlog | '',
  ): Observable<ArticulosBlogAdminPaginados> {
    const parametros = new URLSearchParams({
      page: String(pagina),
      per_page: String(porPagina),
    });
    if (busqueda) parametros.set('search', busqueda);
    if (estado) parametros.set('status', estado);

    return this.api.get<ArticulosBlogAdminPaginados>(`${this.endpoint}?${parametros.toString()}`);
  }

  obtener(id: number): Observable<ArticuloBlogAdminDetalle> {
    return this.api.get<ArticuloBlogAdminDetalle>(`${this.endpoint}/${id}`);
  }

  crear(articulo: ArticuloBlogInput): Observable<ArticuloBlogAdminDetalle> {
    return this.adminApi.post<ArticuloBlogInput, ArticuloBlogAdminDetalle>(
      this.endpoint,
      articulo,
    );
  }

  actualizar(id: number, articulo: ArticuloBlogInput): Observable<ArticuloBlogAdminDetalle> {
    return this.adminApi.put<ArticuloBlogInput, ArticuloBlogAdminDetalle>(
      `${this.endpoint}/${id}`,
      articulo,
    );
  }
}
