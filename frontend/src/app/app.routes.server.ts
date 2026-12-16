import { RenderMode, ServerRoute } from '@angular/ssr';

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
    renderMode: RenderMode.Client,
  },
  {
    path: 'tienda',
    renderMode: RenderMode.Client,
  },
  {
    path: 'nosotros',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'contacto',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'categorias/:slug',
    renderMode: RenderMode.Client,
  },
  {
    path: 'categorias',
    renderMode: RenderMode.Client,
  },
  {
    path: 'productos/:slug',
    renderMode: RenderMode.Client,
  },
  {
    path: 'carrito',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
