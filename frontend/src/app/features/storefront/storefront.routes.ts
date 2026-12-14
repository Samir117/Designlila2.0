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
        path: 'categorias',
        loadComponent: () =>
          import('./categories/pages/categories-list/categories-page.page').then(
            (module) => module.CategoriesPage,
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
