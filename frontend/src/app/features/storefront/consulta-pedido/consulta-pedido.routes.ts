import { Routes } from '@angular/router';

export const consultaPedidoRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/consulta-pedido.page').then((module) => module.ConsultaPedidoPage),
  },
];
