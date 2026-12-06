import { Component, input } from '@angular/core';

@Component({
  selector: 'app-card',
  standalone: true,
  template: '<ng-content />',
  styleUrl: './app-card.css',
  host: {
    class: 'dl-card',
    '[style.width]': 'width()',
    '[style.height]': 'height()',
  },
})
export class AppCard {
  readonly width = input('100%');
  readonly height = input('auto');
}
