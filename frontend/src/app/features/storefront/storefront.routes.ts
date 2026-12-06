import { Routes } from '@angular/router';

export const storefrontRoutes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('./home/home.routes').then((module) => module.homeRoutes),
  },
];
