import { Routes } from '@angular/router';

export const loginRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/login-page.page').then(
        (module) => module.AdminLoginPage,
      ),
  },
];
