import { Component, input, output } from '@angular/core';
import { AppIcon } from '../app-icon/app-icon';
import type { AppIconColor, AppIconSize } from '../app-icon/app-icon';

@Component({
  selector: 'app-menu-item',
  standalone: true,
  imports: [AppIcon],
  template: `
    <button
      type="button"
      class="dl-menu-item"
      [class.dl-menu-item--selected]="selected()"
      [attr.aria-pressed]="selected()"
      [style.color]="textColor()"
      (click)="select.emit(section())"
    >
      <app-icon
        [name]="iconName()"
        [size]="iconSize()"
        [color]="iconColor()"
        [label]="iconLabel()"
      />
      <span class="dl-menu-item__label">{{ label() }}</span>
    </button>
  `,
  styleUrl: './app-menu-item.css',
  host: {
    class: 'dl-menu-item-host',
    '[style.width]': 'width()',
  },
})
export class AppMenuItem {
  readonly section = input.required<string>();
  readonly iconName = input.required<string>();
  readonly label = input.required<string>();
  readonly selected = input(false);
  readonly select = output<string>();
  readonly width = input('100%');
  readonly iconSize = input<AppIconSize>('md');
  readonly iconColor = input<AppIconColor>('heading');
  readonly iconLabel = input<string | null>(null);
  readonly textColor = input<string | null>(null);
}
