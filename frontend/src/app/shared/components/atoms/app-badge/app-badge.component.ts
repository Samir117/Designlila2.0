import { Component, input } from '@angular/core';

export type AppBadgeVariant = 'neutral' | 'brand' | 'item';
export type AppBadgeSize = 'small' | 'medium';

@Component({
  selector: 'app-badge',
  standalone: true,
  templateUrl: './app-badge.component.html',
  styleUrl: './app-badge.component.scss',
})
export class AppBadgeComponent {
  readonly label = input.required<string>();
  readonly variant = input<AppBadgeVariant>('neutral');
  readonly size = input<AppBadgeSize>('medium');
}
