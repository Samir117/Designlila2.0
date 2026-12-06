import { Routes } from '@angular/router';
import { adminAuthGuard } from './admin-auth.guard';
import { AdminLayout } from './ui/admin-layout';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'login',
      },
      {
        path: 'login',
        loadComponent: () =>
          import('./pages/login/login').then((module) => module.AdminLogin),
        title: 'Iniciar sesión | Design Lila',
        data: { seo: { indexable: false } },
      },

      {
        path: 'dashboard',
        canActivate: [adminAuthGuard],
        loadComponent: () =>
          import('./pages/dashboard/dashboard').then(
            (module) => module.Dashboard,
          ),
        title: 'Administración | Design Lila',
        data: { seo: { indexable: false } },
      },
    ],
  },
];
