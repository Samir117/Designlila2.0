import { Component, OnInit, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../../core/seo/site-seo';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { Router } from '@angular/router';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { StorefrontProcessStepsComponent } from '../../components/storefront-process-steps/storefront-process-steps.component';
import { BlogListComponent } from '../../blog/components/blog-list/blog-list.component';
import { WhatsAppContactService } from '../../services/whatsapp-contact.service';
@Component({
  selector: 'app-nosotros-page',
  imports: [
    AppPageHeaderComponent,
    AppButtonComponent,
    AppIconComponent,
    StorefrontProcessStepsComponent,
    BlogListComponent,
  ],
  templateUrl: './nosotros-page.html',
  styleUrl: './nosotros-page.scss',
})
export class NosotrosPage implements OnInit {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);
  private readonly whatsappContact = inject(WhatsAppContactService);

  constructor(private readonly router: Router) {}

  ngOnInit(): void {
    const title = 'Sobre Design Lila | Papelería creativa y regalos personalizados';
    const description =
      'Conoce Design Lila, tienda virtual colombiana de papelería creativa y regalos personalizados. Diseñamos a tu medida y enviamos a toda Colombia.';
    const url = canonicalSiteUrl('/nosotros');

    this.title.setTitle(title);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
  }

  contactWhatsApp(): void {
    this.whatsappContact.contactar();
  }
  abrirtienda(): void {
    void this.router.navigate(['/tienda']);
  }
}
