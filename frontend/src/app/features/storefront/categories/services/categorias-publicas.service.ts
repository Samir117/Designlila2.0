import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import type { CategoriaPublica } from '../modelos/categoria-publica.models';

@Injectable({ providedIn: 'root' })
export class CategoriasPublicasService {
  private readonly api = inject(ApiService);

  listarActivas(): Observable<CategoriaPublica[]> {
    return this.api.get<CategoriaPublica[]>('/categories');
  }
}
