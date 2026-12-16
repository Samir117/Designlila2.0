import { DOCUMENT } from '@angular/common';
import { Injectable, RendererFactory2, inject } from '@angular/core';
import { CANONICAL_SITE_ORIGIN } from './site-seo';

const CANONICAL_LINK_ID = 'page-canonical';
const STRUCTURED_DATA_ID = 'page-structured-data';
const PAGE_ROBOTS_ID = 'page-robots';

@Injectable({ providedIn: 'root' })
export class SeoDocumentService {
  private readonly document = inject(DOCUMENT);
  private readonly renderer = inject(RendererFactory2).createRenderer(null, null);

  setCanonicalUrl(value: string): void {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.origin !== CANONICAL_SITE_ORIGIN) {
      throw new Error('Canonical URLs must use the configured HTTPS site origin.');
    }

    const head = this.document.head;
    if (!head) throw new Error('Cannot add a canonical URL because the document head is missing.');

    let link = this.document.getElementById(CANONICAL_LINK_ID) as HTMLLinkElement | null;
    if (!link) {
      link = this.renderer.createElement('link') as HTMLLinkElement;
      this.renderer.setAttribute(link, 'id', CANONICAL_LINK_ID);
      this.renderer.setAttribute(link, 'rel', 'canonical');
      this.renderer.appendChild(head, link);
    }

    this.renderer.setProperty(link, 'href', url.href);
  }

  setStructuredData(value: Readonly<Record<string, unknown>>): void {
    const json = JSON.stringify(value);
    if (!json) throw new Error('Structured data could not be serialized.');

    const head = this.document.head;
    if (!head) {
      throw new Error('Cannot add structured data because the document head is missing.');
    }

    this.removeElement(STRUCTURED_DATA_ID);

    const script = this.renderer.createElement('script') as HTMLScriptElement;
    this.renderer.setAttribute(script, 'id', STRUCTURED_DATA_ID);
    this.renderer.setAttribute(script, 'type', 'application/ld+json');
    this.renderer.setProperty(
      script,
      'textContent',
      json.replace(/[<>&]/g, (character) => {
        const escapes: Record<string, string> = {
          '<': '\\u003C',
          '>': '\\u003E',
          '&': '\\u0026',
        };
        return escapes[character] ?? character;
      }),
    );
    this.renderer.appendChild(head, script);
  }

  setPageNoIndex(): void {
    const head = this.document.head;
    if (!head) throw new Error('Cannot add a robots directive because the document head is missing.');

    let meta = this.document.getElementById(PAGE_ROBOTS_ID) as HTMLMetaElement | null;
    if (!meta) {
      meta = this.renderer.createElement('meta') as HTMLMetaElement;
      this.renderer.setAttribute(meta, 'id', PAGE_ROBOTS_ID);
      this.renderer.setAttribute(meta, 'name', 'robots');
      this.renderer.appendChild(head, meta);
    }

    this.renderer.setAttribute(meta, 'content', 'noindex, nofollow');
  }

  clearPageRobots(): void {
    this.removeElement(PAGE_ROBOTS_ID);
  }

  clearPageMetadata(): void {
    this.removeElement(CANONICAL_LINK_ID);
    this.removeElement(STRUCTURED_DATA_ID);
    this.clearPageRobots();
  }

  private removeElement(id: string): void {
    const element = this.document.getElementById(id);
    if (element?.parentNode) {
      this.renderer.removeChild(element.parentNode, element);
    }
  }
}
