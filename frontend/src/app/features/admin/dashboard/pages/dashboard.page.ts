import { Component } from '@angular/core';
import { DashboardMetricCardComponent } from '../components/dashboard-metric-card/dashboard-metric-card.component';

type DashboardMetric = {
  label: string;
  note: string;
  tone: 'lilac' | 'violet' | 'paper' | 'ink';
};

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [DashboardMetricCardComponent],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  protected readonly metrics: DashboardMetric[] = [
    { label: 'Pedidos totales', note: 'Incluye todos los estados', tone: 'lilac' },
    { label: 'Pagos aprobados', note: 'Monto confirmado', tone: 'violet' },
    { label: 'Clientes', note: 'Registrados en la tienda', tone: 'paper' },
    { label: 'Productos activos', note: 'Visibles en el catálogo', tone: 'ink' },
  ];
}
