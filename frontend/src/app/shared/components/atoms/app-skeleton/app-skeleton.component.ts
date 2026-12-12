import { Component, input } from '@angular/core';

export type AppSkeletonShape = 'circle' | 'rectangle' | 'text';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  templateUrl: './app-skeleton.component.html',
  styleUrl: './app-skeleton.component.scss',
  host: {
    '[style.--app-skeleton-width]': 'width()',
    '[style.--app-skeleton-height]': 'height()',
    '[class.app-skeleton--circle]': 'shape() === "circle"',
  },
})
export class AppSkeletonComponent {
  readonly shape = input<AppSkeletonShape>('text');
  readonly width = input<string | null>(null);
  readonly height = input<string | null>(null);
  readonly label = input<string | null>(null);
}
