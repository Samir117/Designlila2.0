import { Component, OnInit, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SeoDocumentService } from '../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../core/seo/site-seo';

@Component({
  selector: 'app-terminos-condiciones',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './terminos-condiciones.html',
  styleUrl: './terminos-condiciones.scss',
})
export class TerminosCondiciones implements OnInit {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);

  ngOnInit(): void {
    const title = 'Términos y condiciones | Design Lila';
    const description =
      'Consulta los términos de compra, personalización, pagos, envíos y atención de Design Lila.';
    const url = canonicalSiteUrl('/terminosycondiciones');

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
