import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import { ProductosPublicosService } from './productos-publicos.service';

describe('ProductosPublicosService', () => {
  it('envía el slug como filtro de categoría al consultar el catálogo', () => {
    const api = { get: vi.fn().mockReturnValue(of({ items: [], pagination: {} })) };
    TestBed.configureTestingModule({
      providers: [ProductosPublicosService, { provide: ApiService, useValue: api }],
    });

    TestBed.inject(ProductosPublicosService).listarCatalogo({
      page: 1,
      perPage: 6,
      sort: 'newest',
      category: 'agendas-y-libretas',
    });

    expect(api.get).toHaveBeenCalledWith(
      '/products?page=1&per_page=6&sort=newest&category=agendas-y-libretas',
    );
  });
});
