import { inject } from '@angular/core';
import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { BlogPublicoService } from './features/storefront/blog/services/blog-publico.service';
import { CatalogoProductosService } from './features/storefront/productos/servicios/catalogo-productos.service';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'admin',
    renderMode: RenderMode.Client,
  },
  {
    path: 'admin/**',
    renderMode: RenderMode.Client,
  },
  {
    path: 'blog',
    renderMode: RenderMode.Client,
  },
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      const blogService = inject(BlogPublicoService);
      const slugs = await blogService.listarSlugsPublicados();
      return slugs.map((slug) => ({ slug }));
    },
    fallback: PrerenderFallback.Client,
  },
  {
    path: 'nosotros',
    renderMode: RenderMode.Client,
  },
  {
    path: 'contacto',
    renderMode: RenderMode.Client,
  },
  {
    path: 'categorias/:slug',
    renderMode: RenderMode.Client,
  },
  {
    path: 'productos/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      const productsService = inject(CatalogoProductosService);
      const slugs = await productsService.listarSlugsPublicos();
      return slugs.map((slug) => ({ slug }));
    },
    fallback: PrerenderFallback.Client,
  },
  {
    path: 'carrito',
    renderMode: RenderMode.Client,
  },
  {
    path: 'categorias',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
