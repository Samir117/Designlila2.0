import { Component, computed, input } from '@angular/core';

export type AppCardVariant = 'outlined' | 'elevated' | 'flat';
export type AppCardPadding = 'none' | 'small' | 'medium' | 'large';
export type AppCardLayout = 'block' | 'flex' | 'grid';
export type AppCardDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';
export type AppCardAlignItems = 'stretch' | 'center' | 'flex-start' | 'flex-end' | 'baseline';
export type AppCardJustifyContent =
  'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';

@Component({
  selector: 'app-card',
  standalone: true,
  host: {
    '[style.--app-card-width]': 'width()',
    '[style.--app-card-height]': 'height()',
    '[style.--app-card-min-width]': 'minWidth()',
    '[style.--app-card-max-width]': 'maxWidth()',
    '[style.--app-card-min-height]': 'minHeight()',
    '[style.--app-card-max-height]': 'maxHeight()',
    '[style.--app-card-layout]': 'layout()',
    '[style.--app-card-direction]': 'direction()',
    '[style.--app-card-flex-wrap]': 'wrap() ? "wrap" : "nowrap"',
    '[style.--app-card-gap]': 'gap()',
    '[style.--app-card-align-items]': 'alignItems()',
    '[style.--app-card-justify-content]': 'justifyContent()',
    '[style.--app-card-grid-template-columns]': 'gridTemplateColumns()',
    '[style.--app-card-grid-template-rows]': 'gridTemplateRows()',
    '[style.--app-card-border-radius]': 'borderRadius()',
    '[style.--app-card-custom-padding]': 'customPadding()',
  },
  templateUrl: './app-card.component.html',
  styleUrl: './app-card.component.scss',
})
export class AppCardComponent {
  readonly variant = input<AppCardVariant>('outlined');
  readonly padding = input<AppCardPadding | (string & {})>('medium');
  readonly width = input<string | null>(null);
  readonly height = input<string | null>(null);
  readonly minWidth = input<string | null>(null);
  readonly maxWidth = input<string | null>(null);
  readonly minHeight = input<string | null>(null);
  readonly maxHeight = input<string | null>(null);
  readonly layout = input<AppCardLayout>('block');
  readonly direction = input<AppCardDirection>('column');
  readonly wrap = input(false);
  readonly gap = input<string | null>(null);
  readonly alignItems = input<AppCardAlignItems>('stretch');
  readonly justifyContent = input<AppCardJustifyContent>('flex-start');
  readonly gridTemplateColumns = input<string | null>(null);
  readonly gridTemplateRows = input<string | null>(null);
  readonly borderRadius = input<string | null>(null);

  protected readonly customPadding = computed(() => {
    const padding = this.padding();

    switch (padding) {
      case 'none':
      case 'small':
      case 'medium':
      case 'large':
        return null;
      default:
        return padding;
    }
  });
}
