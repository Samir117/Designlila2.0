import { Component, computed, input, numberAttribute } from '@angular/core';
import {
  LucideBookCheck,
  LucideBox,
  LucideDynamicIcon,
  LucideLayoutDashboard,
  LucideMonitorPlay,
  LucidePackage,
  LucidePackageOpen,
  LucidePackageSearch,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideShoppingCart,
  LucideTrash2,
  provideLucideIcons,
  LucideIcon,
} from '@lucide/angular';

export type IconName =
  | 'book-check'
  | 'box'
  | 'layout-dashboard'
  | 'monitor-play'
  | 'package'
  | 'package-open'
  | 'package-search'
  | 'pencil'
  | 'plus'
  | 'search'
  | 'shopping-cart'
  | 'trash-2';

export type IconColor =
  | 'accent'
  | 'background'
  | 'body'
  | 'danger'
  | 'heading'
  | 'info'
  | 'lilac'
  | 'muted'
  | 'success'
  | 'warning';
export type IconSize = 'sm' | 'md' | 'lg' | 'xl';

export type AppIconColor = IconColor;
export type AppIconSize = IconSize;

const ICON_COLORS: Record<IconColor, string> = {
  accent: 'var(--color-accent)',
  background: 'var(--color-background)',
  body: 'var(--color-body)',
  danger: 'var(--color-danger)',
  heading: 'var(--color-heading)',
  info: 'var(--color-info)',
  lilac: 'var(--color-lilac-light)',
  muted: 'var(--color-body-muted)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
};

const ICON_SIZES: Record<IconSize, number> = {
  sm: 16,
  md: 24,
  lg: 32,
  xl: 40,
};

export function provideDesignSystemIcons() {
  return provideLucideIcons(
    LucideBookCheck,
    LucideBox,
    LucideLayoutDashboard,
    LucideMonitorPlay,
    LucidePackage,
    LucidePackageOpen,
    LucidePackageSearch,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    LucideShoppingCart,
    LucideTrash2,
  );
}

@Component({
  selector: 'app-icon',
  standalone: true,
  imports: [AppIcon,

  ],
  templateUrl: './icon.html',
  styleUrl: './icon.scss',
})
export class AppIcon {
  readonly name = input.required<IconName>();
  readonly size = input<IconSize>('md');
  readonly color = input<IconColor>('body');
  readonly strokeWidth = input(2, { transform: numberAttribute });
  readonly label = input<string | null>(null);

  protected readonly pixelSize = computed(() => ICON_SIZES[this.size()]);
  protected readonly cssColor = computed(() => ICON_COLORS[this.color()]);
}
