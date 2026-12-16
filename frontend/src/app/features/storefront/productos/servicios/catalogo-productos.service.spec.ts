import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import { CatalogoProductosService } from './catalogo-productos.service';

describe('CatalogoProductosService', () => {
  it('obtiene slugs públicos de todas las páginas para el prerender', async () => {
    const api = {
      get: vi
        .fn()
        .mockReturnValueOnce(
          of({
            items: [{ slug: 'producto-uno' }],
            pagination: { page: 1, per_page: 1, total: 2 },
          }),
        )
        .mockReturnValueOnce(
          of({
            items: [{ slug: 'producto-dos' }],
            pagination: { page: 2, per_page: 1, total: 2 },
          }),
        ),
    };
    TestBed.configureTestingModule({
      providers: [CatalogoProductosService, { provide: ApiService, useValue: api }],
    });

    await expect(TestBed.inject(CatalogoProductosService).listarSlugsPublicos()).resolves.toEqual([
      'producto-uno',
      'producto-dos',
    ]);
    expect(api.get).toHaveBeenNthCalledWith(1, '/products?page=1&per_page=100&sort=newest');
    expect(api.get).toHaveBeenNthCalledWith(2, '/products?page=2&per_page=100&sort=newest');
  });
});
