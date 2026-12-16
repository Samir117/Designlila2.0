import { Component, OnInit, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SeoDocumentService } from '../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../core/seo/site-seo';

@Component({
  selector: 'app-politicas-privacidad',
  imports: [],
  templateUrl: './politicas-privacidad.html',
  styleUrl: './politicas-privacidad.scss',
})
export class PoliticasPrivacidad implements OnInit {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);

  ngOnInit(): void {
    const title = 'Política de privacidad | Design Lila';
    const description =
      'Conoce cómo Design Lila recopila, utiliza y protege los datos personales de sus clientes y visitantes.';
    const url = canonicalSiteUrl('/politicas-privacidad');

    this.title.setTitle(title);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
  }
}
