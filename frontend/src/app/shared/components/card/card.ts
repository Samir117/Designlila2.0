import { Component, input } from '@angular/core';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardVariant = 'default' | 'outlined' | 'soft';
export type CardShadow = 'none' | 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-card',
  standalone: true,
  template: '<ng-content />',
  styleUrl: './card.scss',
  host: {
    class: 'dl-card',
    '[style.width]': 'width()',
    '[style.height]': 'height()',
    '[class.dl-card--padding-none]': "padding() === 'none'",
    '[class.dl-card--padding-sm]': "padding() === 'sm'",
    '[class.dl-card--padding-md]': "padding() === 'md'",
    '[class.dl-card--padding-lg]': "padding() === 'lg'",
    '[class.dl-card--outlined]': "variant() === 'outlined'",
    '[class.dl-card--soft]': "variant() === 'soft'",
    '[class.dl-card--shadow-sm]': "shadow() === 'sm'",
    '[class.dl-card--shadow-md]': "shadow() === 'md'",
    '[class.dl-card--shadow-lg]': "shadow() === 'lg'",
  },
})
export class AppCard {
  readonly padding = input<CardPadding>('md');
  readonly variant = input<CardVariant>('default');
  readonly shadow = input<CardShadow>('none');
  readonly width = input('100%');
  readonly height = input('auto');
}
