import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import type { CategoriaCreacion, CategoriaEdicion, CategoriaGuardada } from '../modelos/categoria.models';
import { ApiService } from '../../../../core/api/api.service';

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly adminApi = inject(AdministradorApiService);
  private readonly api = inject(ApiService);
  private readonly endpoint = '/admin';

  crear(categoria: CategoriaCreacion): Observable<CategoriaGuardada> {
    return this.adminApi.post<CategoriaCreacion, CategoriaGuardada>('/admin/categories', categoria);
  }

  listarCategorias(): Observable<CategoriaGuardada[]> {
    return this.api.get<CategoriaGuardada[]>(`${this.endpoint}/categories`);
  }

  listarActivas(): Observable<CategoriaGuardada[]> {
    return this.api.get<CategoriaGuardada[]>('/categories');
  }

  editarCategoria(id: number, categoria: CategoriaEdicion): Observable<CategoriaGuardada> {
    return this.adminApi.patch<CategoriaEdicion, CategoriaGuardada>(
      `/admin/categories/${id}`,
      categoria,
    );
  }
}
