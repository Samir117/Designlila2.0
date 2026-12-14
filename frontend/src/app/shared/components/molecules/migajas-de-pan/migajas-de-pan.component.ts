import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  Renderer2,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { MigajaDePan } from '../../../modelos/migajas-de-pan.models';

@Component({
  selector: 'app-migajas-de-pan',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './migajas-de-pan.component.html',
  styleUrl: './migajas-de-pan.component.scss',
})
export class MigajasDePanComponent {
  readonly migajas = input<readonly MigajaDePan[]>([]);
  readonly origenSitio = input<string | null>(null);

  protected readonly datosEstructurados = computed(() => {
    const baseUrl = this.obtenerOrigenValido(this.origenSitio());
    const migajas = this.migajas();

    if (!baseUrl || migajas.length < 2 || migajas.some((item) => !item.texto.trim())) {
      return null;
    }

    const itemListElement = migajas.map((migaja, indice) => {
      const posicion = indice + 1;
      const elemento: { '@type': 'ListItem'; position: number; name: string; item?: string } = {
        '@type': 'ListItem',
        position: posicion,
        name: migaja.texto,
      };

      if (migaja.url) {
        const url = this.obtenerUrlInterna(migaja.url, baseUrl);
        if (!url) return null;
        elemento.item = url;
      } else if (posicion < migajas.length) {
        return null;
      }

      return elemento;
    });

    if (itemListElement.some((elemento) => elemento === null)) return null;

    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement,
    }).replace(/[<>&]/g, (caracter) => {
      const escapes: Record<string, string> = { '<': '\\u003C', '>': '\\u003E', '&': '\\u0026' };
      return escapes[caracter] ?? caracter;
    });
  });

  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly renderer = inject(Renderer2);
  private scriptJsonLd: HTMLElement | null = null;

  private readonly sincronizarJsonLd = effect(() => {
    this.actualizarDatosEstructurados(this.datosEstructurados());
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.eliminarScriptJsonLd());
  }

  private obtenerOrigenValido(value: string | null): URL | null {
    if (!value?.trim()) return null;

    try {
      const url = new URL(value);
      const secureOrigin =
        url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname));
      if (
        !secureOrigin ||
        Boolean(url.username || url.password) ||
        url.pathname !== '/' ||
        url.search ||
        url.hash
      ) {
        return null;
      }
      return url;
    } catch {
      return null;
    }
  }

  private obtenerUrlInterna(path: string, origin: URL): string | null {
    try {
      const url = new URL(path, origin);
      if (url.origin !== origin.origin || !['http:', 'https:'].includes(url.protocol)) return null;
      return url.href;
    } catch {
      return null;
    }
  }

  private actualizarDatosEstructurados(jsonLd: string | null): void {
    this.eliminarScriptJsonLd();

    if (!jsonLd || !this.document.head) return;

    const script = this.renderer.createElement('script') as HTMLElement;
    this.renderer.setAttribute(script, 'type', 'application/ld+json');
    this.renderer.setProperty(script, 'textContent', jsonLd);
    this.renderer.appendChild(this.document.head, script);
    this.scriptJsonLd = script;
  }

  private eliminarScriptJsonLd(): void {
    if (!this.scriptJsonLd) return;

    if (this.document.head?.contains(this.scriptJsonLd)) {
      this.renderer.removeChild(this.document.head, this.scriptJsonLd);
    }
    this.scriptJsonLd = null;
  }
}
