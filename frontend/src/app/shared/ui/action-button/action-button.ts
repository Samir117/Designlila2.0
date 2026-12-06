import { booleanAttribute, Component, computed, input } from '@angular/core';
import { AppIcon } from '../app-icon/app-icon';
import type { AppIconColor, AppIconSize } from '../app-icon/app-icon';

export type AppButtonVariant = 'primary' | 'outline' | 'soft';
export type AppButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [AppIcon],
  template: `
    <button
      class="dl-button"
      [class.dl-button--primary]="variant() === 'primary'"
      [class.dl-button--outline]="variant() === 'outline'"
      [class.dl-button--soft]="variant() === 'soft'"
      [class.dl-button--sm]="size() === 'sm'"
      [class.dl-button--md]="size() === 'md'"
      [class.dl-button--lg]="size() === 'lg'"
      [type]="type()"
      [disabled]="disabled()"
      [attr.aria-busy]="busy() ? 'true' : null"
    >
      @if (icon(); as iconName) {
        <app-icon [name]="iconName" [size]="iconSize()" [color]="iconColor()" />
      }
      <ng-content />
    </button>
  `,
  host: {
    class: 'dl-button-host',
  },
})
export class AppButton {
  readonly variant = input<AppButtonVariant>('primary');
  readonly size = input<AppButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly busy = input(false);
  readonly icon = input<string | null>(null);

  protected readonly iconColor = computed<AppIconColor>(() =>
    this.variant() === 'primary' ? 'background' : 'accent',
  );
  protected readonly iconSize = computed<AppIconSize>(() => (this.size() === 'lg' ? 'md' : 'sm'));
}
