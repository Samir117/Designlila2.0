import { Component, computed, input } from '@angular/core';
import { AppIcon } from '../app-icon/app-icon';
import type { AppIconColor, AppIconSize } from '../app-icon/app-icon';

export type AppBadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
export type AppBadgeSize = 'sm' | 'md' | 'lg';

const BADGE_ICON_COLORS: Record<AppBadgeVariant, AppIconColor> = {
  neutral: 'muted',
  primary: 'accent',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
};

const BADGE_ICON_SIZES: Record<AppBadgeSize, AppIconSize> = {
  sm: 'sm',
  md: 'sm',
  lg: 'md',
};

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [AppIcon],
  template: `
    <span
      class="dl-badge"
      [class.dl-badge--neutral]="variant() === 'neutral'"
      [class.dl-badge--primary]="variant() === 'primary'"
      [class.dl-badge--success]="variant() === 'success'"
      [class.dl-badge--warning]="variant() === 'warning'"
      [class.dl-badge--danger]="variant() === 'danger'"
      [class.dl-badge--info]="variant() === 'info'"
      [class.dl-badge--sm]="size() === 'sm'"
      [class.dl-badge--md]="size() === 'md'"
      [class.dl-badge--lg]="size() === 'lg'"
    >
      @if (icon(); as iconName) {
        <app-icon [name]="iconName" [size]="iconSize()" [color]="iconColor()" />
      }
      <span class="dl-badge__text">{{ text() }}</span>
    </span>
  `,
  styleUrl: './app-badge.css',
})
export class AppBadge {
  readonly text = input.required<string>();
  readonly icon = input<string | null>(null);
  readonly variant = input<AppBadgeVariant>('neutral');
  readonly size = input<AppBadgeSize>('md');

  protected readonly iconColor = computed(() => BADGE_ICON_COLORS[this.variant()]);
  protected readonly iconSize = computed(() => BADGE_ICON_SIZES[this.size()]);
}
