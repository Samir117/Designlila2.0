import {
  booleanAttribute,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { AppIcon } from '../icon/icon';
import type { AppIconColor, AppIconSize, IconName } from '../icon/icon';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'outline'
  | 'ghost'
  | 'soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [AppIcon],
  templateUrl: './button.html',
  styleUrl: './button.scss',
  host: {
    class: 'dl-button-host',
  },
})
export class AppButton {
  readonly label = input<string | null>(null);
  readonly icon = input<IconName | null>(null);
  readonly size = input<ButtonSize>('md');
  readonly variant = input<ButtonVariant>('primary');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly busy = input(false, { transform: booleanAttribute });
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly clicked = output<MouseEvent>();

  protected readonly isLoading = computed(() => this.loading() || this.busy());
  protected readonly isDisabled = computed(() => this.disabled() || this.isLoading());
  protected readonly iconColor = computed<AppIconColor>(() =>
    this.variant() === 'primary' || this.variant() === 'danger'
      ? 'background'
      : 'accent',
  );
  protected readonly iconSize = computed<AppIconSize>(() =>
    this.size() === 'lg' ? 'md' : 'sm',
  );
}
