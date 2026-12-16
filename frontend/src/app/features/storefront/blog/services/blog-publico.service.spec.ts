import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import { BlogPublicoService } from './blog-publico.service';

describe('BlogPublicoService', () => {
  it('obtiene slugs publicados de todas las páginas para el prerender', async () => {
    const api = {
      get: vi
        .fn()
        .mockReturnValueOnce(
          of({
            items: [{ slug: 'articulo-uno' }],
            pagination: { page: 1, per_page: 1, total: 2 },
          }),
        )
        .mockReturnValueOnce(
          of({
            items: [{ slug: 'articulo-dos' }],
            pagination: { page: 2, per_page: 1, total: 2 },
          }),
        ),
    };
    TestBed.configureTestingModule({
      providers: [BlogPublicoService, { provide: ApiService, useValue: api }],
    });

    await expect(TestBed.inject(BlogPublicoService).listarSlugsPublicados()).resolves.toEqual([
      'articulo-uno',
      'articulo-dos',
    ]);
    expect(api.get).toHaveBeenNthCalledWith(1, '/blog?page=1&per_page=100');
    expect(api.get).toHaveBeenNthCalledWith(2, '/blog?page=2&per_page=100');
  });
});
