import { Component, input, output } from '@angular/core';
import { AppIcon } from '../../../../shared/components/icon/icon';
import type { AppIconColor, AppIconSize, IconName } from '../../../../shared/components/icon/icon';

@Component({
  selector: 'app-menu-item',
  standalone: true,
  imports: [AppIcon],
  templateUrl: './menu-item.html',
  styleUrl: './menu-item.scss',
  host: {
    class: 'dl-menu-item-host',
    '[style.width]': 'width()',
  },
})
export class AppMenuItem {
  readonly section = input.required<string>();
  readonly iconName = input.required<IconName>();
  readonly label = input.required<string>();
  readonly selected = input(false);
  readonly select = output<string>();
  readonly width = input('100%');
  readonly iconSize = input<AppIconSize>('md');
  readonly iconColor = input<AppIconColor>('heading');
  readonly iconLabel = input<string | null>(null);
  readonly textColor = input<string | null>(null);
}
