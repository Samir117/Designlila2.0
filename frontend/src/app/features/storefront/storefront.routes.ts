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
        loadChildren: () =>
          import('./home/home.routes').then((module) => module.homeRoutes),
      },
      {
        path: 'tienda',
        loadComponent: () =>
          import('./products/pages/store-page.page').then(
            (module) => module.StorePage,
          ),
      },
    ],
  },
];
