import { Component, computed, input } from '@angular/core';
import { AppIcon } from '../icon/icon';
import type { AppIconColor, AppIconSize, IconName } from '../icon/icon';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type BadgeSize = 'sm' | 'md' | 'lg';

const BADGE_ICON_COLORS: Record<BadgeVariant, AppIconColor> = {
  neutral: 'muted',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
};

const BADGE_ICON_SIZES: Record<BadgeSize, AppIconSize> = {
  sm: 'sm',
  md: 'sm',
  lg: 'md',
};

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [AppIcon],
  templateUrl: './badge.html',
  styleUrl: './badge.scss',
})
export class AppBadge {
  readonly label = input.required<string>();
  readonly icon = input<IconName | null>(null);
  readonly variant = input<BadgeVariant>('neutral');
  readonly size = input<BadgeSize>('md');

  protected readonly iconColor = computed(() => BADGE_ICON_COLORS[this.variant()]);
  protected readonly iconSize = computed(() => BADGE_ICON_SIZES[this.size()]);
}
