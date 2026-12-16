import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('./features/storefront/storefront.routes').then(
        (module) => module.storefrontRoutes,
      ),
  },
  {
    path: 'admin',
    loadChildren: () =>
      import('./features/admin/admin.routes').then(
        (module) => module.adminRoutes,
      ),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/storefront/not-found/not-found-page.component').then(
        (module) => module.NotFoundPageComponent,
      ),
  },
];
