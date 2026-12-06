import { Component, input, model, output } from '@angular/core';
import { AppIcon } from '../icon/icon';
import type { AppIconColor, AppIconSize, IconName } from '../icon/icon';

export type SearchIconPosition = 'start' | 'end';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [AppIcon],
  templateUrl: './search.html',
  styleUrl: './search.scss',
})
export class AppSearch {
  readonly label = input('Buscar');
  readonly placeholder = input('Buscar...');
  readonly iconName = input<IconName | null>(null);
  readonly iconPosition = input<SearchIconPosition>('start');
  readonly iconSize = input<AppIconSize>('sm');
  readonly iconColor = input<AppIconColor>('muted');
  readonly disabled = input(false);

  readonly value = model('');
  readonly search = output<string>();

  onInput(event: Event): void {
    const target = event.currentTarget;
    if (target instanceof HTMLInputElement) {
      this.value.set(target.value);
    }
  }

  onSubmit(event: SubmitEvent): void {
    event.preventDefault();
    if (this.disabled()) {
      return;
    }

    this.search.emit(this.value().trim());
  }

  onEnter(event: Event): void {
    if (this.disabled()) {
      return;
    }

    event.preventDefault();
    this.search.emit(this.value().trim());
  }
}
