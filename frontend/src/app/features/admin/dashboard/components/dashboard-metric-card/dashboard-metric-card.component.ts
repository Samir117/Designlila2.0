import { Component, input } from '@angular/core';

export type DashboardMetricTone = 'lilac' | 'violet' | 'paper' | 'ink';

@Component({
  selector: 'app-dashboard-metric-card',
  standalone: true,
  templateUrl: './dashboard-metric-card.component.html',
  styleUrl: './dashboard-metric-card.component.scss',
})
export class DashboardMetricCardComponent {
  readonly label = input.required<string>();
  readonly note = input.required<string>();
  readonly tone = input<DashboardMetricTone>('lilac');
}
