import { Routes } from '@angular/router';
import { StorefrontLayoutComponent } from './layouts/storefront-layout/storefront-layout.component';

export const storefrontRoutes: Routes = [
  {
    path: '',
    component: StorefrontLayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadChildren: () => import('./home/home.routes').then((module) => module.homeRoutes),
      },
      {
        path: 'tienda',
        loadComponent: () =>
          import('./products/pages/store-page.page').then((module) => module.StorePage),
      },
      {
        path: 'productos/:slug',
        loadComponent: () =>
          import('./productos/productos-page/productos-page').then(
            (module) => module.ProductosPage,
          ),
      },
      {
        path: 'carrito',
        loadComponent: () =>
          import('./carrito/pages/carrito.page').then((module) => module.CarritoPage),
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./checkout/pages/checkout.page').then((module) => module.CheckoutPage),
      },
      {
        path: 'blog/:slug',
        loadComponent: () =>
          import('./blog/pages/blog-article-page/blog-article-page').then(
            (module) => module.BlogArticlePage,
          ),
      },
      {
        path: 'blog',
        loadComponent: () => import('./blog/blog-page/blog-page').then((module) => module.BlogPage),
      },
      {
        path: 'nosotros',
        loadComponent: () =>
          import('./nosotros/nosotros-page/nosotros-page').then((module) => module.NosotrosPage),
      },
      {
        path: 'terminosycondiciones',
        loadComponent: () =>
          import('./terminos-condiciones/terminos-condiciones').then(
            (module) => module.TerminosCondiciones,
          ),
      },
      {
        path: 'politicas-privacidad',
        loadComponent: () =>
          import('./politicas-privacidad/politicas-privacidad').then(
            (module) => module.PoliticasPrivacidad,
          ),
      },
      {
        path: 'contacto',
        loadComponent: () =>
          import('./contacto/contacto-page/contacto-page').then((module) => module.ContactoPage),
      },
      {
        path: 'contacto',
        loadComponent: () =>
          import('./contacto/contacto-page/contacto-page').then((module) => module.ContactoPage),
      },
      {
        path: 'categorias',
        loadComponent: () =>
          import('./categories/pages/categories-list/categories-page.page').then(
            (module) => module.CategoriesPage,
          ),
      },
      {
        path: 'consulta-pedido',
        loadChildren: () =>
          import('./consulta-pedido/consulta-pedido.routes').then(
            (module) => module.consultaPedidoRoutes,
          ),
      },
      {
        path: 'categorias/:slug',
        loadComponent: () =>
          import('./categories/pages/category-products/category-page.page').then(
            (module) => module.CategoryPage,
          ),
      },
    ],
  },
];
