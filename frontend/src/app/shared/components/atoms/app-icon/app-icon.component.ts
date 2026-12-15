import { Component, computed, input, numberAttribute, signal } from '@angular/core';

const LUCIDE_CDN_URL =
  'https://cdn.jsdelivr.net/npm/lucide-static@1.88.0/icons';
const ICON_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type AppIconName = string;

@Component({
  selector: 'app-icon',
  standalone: true,
  templateUrl: './app-icon.component.html',
  styleUrl: './app-icon.component.scss',
})
export class AppIconComponent {
  readonly name = input.required<AppIconName>();
  readonly size = input(24, { transform: numberAttribute });
  readonly text = input('');
  readonly description = input('');
  readonly iconColor = input('');
  readonly textColor = input('');
  readonly descriptionColor = input('');
  protected readonly iconLoaded = signal(false);
  protected readonly iconLoadError = signal(false);

  protected readonly iconUrl = computed(() => {
    const name = this.name();
    if (!ICON_NAME_PATTERN.test(name)) {
      throw new Error(`Invalid Lucide icon name: "${name}".`);
    }

    return `${LUCIDE_CDN_URL}/${name}.svg`;
  });

  protected readonly maskImage = computed(() => `url("${this.iconUrl()}")`);

  protected handleIconLoad(): void {
    this.iconLoaded.set(true);
    this.iconLoadError.set(false);
  }

  protected handleIconError(event: Event): void {
    this.iconLoaded.set(false);
    this.iconLoadError.set(true);
    console.error(
      `Could not load Lucide icon "${this.name()}" from the CDN.`,
      event,
    );
  }
}
