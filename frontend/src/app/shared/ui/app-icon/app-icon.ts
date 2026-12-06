import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  PLATFORM_ID,
  Renderer2,
  ViewChild,
  inject,
  numberAttribute,
} from '@angular/core';

type LucideApi = {
  createIcons(options?: { attrs?: Record<string, string>; root?: Element | Document }): void;
};

declare global {
  interface Window {
    lucide?: LucideApi;
  }
}

export const APP_ICON_COLORS = {
  accent: 'var(--color-accent)',
  heading: 'var(--color-heading)',
  body: 'var(--color-body)',
  muted: 'var(--color-body-muted)',
  success: 'var(--color-success)',
  danger: 'var(--color-danger)',
  warning: 'var(--color-warning)',
  info: 'var(--color-info)',
  background: 'var(--color-background)',
  lilac: 'var(--color-lilac-light)',
} as const;

export type AppIconColor = keyof typeof APP_ICON_COLORS;

export const APP_ICON_SIZES = {
  sm: 16,
  md: 24,
  lg: 32,
  xl: 40,
} as const;

export type AppIconSize = keyof typeof APP_ICON_SIZES;

@Component({
  selector: 'app-icon',
  standalone: true,
  templateUrl: './app-icon.html',
  styleUrl: './app-icon.css',
})
export class AppIcon implements AfterViewInit, OnChanges {
  @Input({ required: true }) name = '';
  @Input() size: AppIconSize = 'md';
  @Input() color: AppIconColor = 'body';
  @Input({ transform: numberAttribute }) strokeWidth = 2;
  @Input() label: string | null = null;

  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly renderer = inject(Renderer2);
  @ViewChild('iconHost') private iconHost!: ElementRef<HTMLElement>;
  private viewReady = false;

  get pixelSize(): number | undefined {
    return APP_ICON_SIZES[this.size];
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderIcon();
  }

  ngOnChanges(): void {
    if (this.viewReady) {
      this.renderIcon();
    }
  }

  private renderIcon(): void {
    const host = this.iconHost.nativeElement;
    this.clearHost(host);

    if (!this.isBrowser) {
      return;
    }

    const iconName = this.name.trim();
    if (!iconName) {
      console.error('[app-icon] The name input must contain a Lucide icon name.');
      return;
    }

    const pixelSize = this.pixelSize;
    if (!pixelSize) {
      console.error(`[app-icon] Unsupported size token: "${this.size}".`);
      return;
    }

    if (!Number.isFinite(this.strokeWidth) || this.strokeWidth <= 0) {
      console.error('[app-icon] The strokeWidth input must be a positive number.');
      return;
    }

    const color = APP_ICON_COLORS[this.color];
    if (!color) {
      console.error(`[app-icon] Unsupported color token: "${this.color}".`);
      return;
    }

    const lucide = this.document.defaultView?.lucide;
    if (!lucide) {
      console.error('[app-icon] Lucide CDN did not load. Check the connection to unpkg.com.');
      return;
    }

    const placeholder = this.renderer.createElement('i');
    this.renderer.setAttribute(placeholder, 'data-lucide', iconName);
    this.renderer.appendChild(host, placeholder);

    lucide.createIcons({
      root: host,
      attrs: {
        width: String(pixelSize),
        height: String(pixelSize),
        stroke: color,
        'stroke-width': String(this.strokeWidth),
        'aria-hidden': 'true',
        focusable: 'false',
      },
    });

    if (!host.querySelector('svg')) {
      console.error(`[app-icon] Lucide icon "${iconName}" was not found.`);
    }
  }

  private clearHost(host: HTMLElement): void {
    while (host.firstChild) {
      this.renderer.removeChild(host, host.firstChild);
    }
  }
}
