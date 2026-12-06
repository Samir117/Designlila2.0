import { Routes } from '@angular/router';

export const dashboardRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/dashboard.page').then(
        (module) => module.DashboardPage,
      ),
  },
];
