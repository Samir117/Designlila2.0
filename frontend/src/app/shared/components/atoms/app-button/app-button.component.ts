import { Component, computed, input } from '@angular/core';
import { AppIconComponent } from '../app-icon/app-icon.component';
import type { AppIconName } from '../app-icon/app-icon.component';

export type AppButtonVariant = 'solid' | 'outline' | 'soft';
export type AppButtonSize = 'small' | 'medium' | 'large';
export type AppButtonType = 'button' | 'submit' | 'reset';
export type AppButtonIconPosition = 'start' | 'end';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [AppIconComponent],
  host: {
    '[class.app-button-host--full-width]': 'fullWidth()',
  },
  templateUrl: './app-button.component.html',
  styleUrl: './app-button.component.scss',
})
export class AppButtonComponent {
  readonly label = input.required<string>();
  readonly ariaLabel = input<string | null>(null);
  readonly icon = input<AppIconName | null>(null);
  readonly iconPosition = input<AppButtonIconPosition>('start');
  readonly size = input<AppButtonSize>('medium');
  readonly variant = input<AppButtonVariant>('solid');
  readonly type = input<AppButtonType>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly fullWidth = input(false);
  readonly iconOnly = input(false);

  protected readonly iconName = computed(() => this.icon() ?? 'plus');
}
