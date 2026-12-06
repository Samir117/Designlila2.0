import { Component, input } from '@angular/core';

export type LoadingSize = 'sm' | 'md' | 'lg';
export type LoadingVariant = 'spinner' | 'dots' | 'bar';

@Component({
  selector: 'app-loading',
  standalone: true,
  templateUrl: './loading.html',
  styleUrl: './loading.scss',
})
export class AppLoading {
  readonly size = input<LoadingSize>('md');
  readonly variant = input<LoadingVariant>('spinner');
  readonly message = input('');
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  protected get statusLabel(): string {
    return this.ariaLabel() || this.message() || 'Cargando';
  }
}
