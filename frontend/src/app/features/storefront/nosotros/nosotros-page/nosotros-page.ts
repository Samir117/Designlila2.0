import { Component, inject } from '@angular/core';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { Router } from '@angular/router';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { StorefrontProcessStepsComponent } from '../../components/storefront-process-steps/storefront-process-steps.component';
import { BlogCardComponent } from '../../blog/components/blog-card/blog-card.component';
import { BlogResumenPublico } from '../../blog/modelos/blog-publico.models';
import { WhatsAppContactService } from '../../services/whatsapp-contact.service';
@Component({
  selector: 'app-nosotros-page',
  imports: [
    AppPageHeaderComponent,
    AppButtonComponent,
    AppIconComponent,
    StorefrontProcessStepsComponent,
    BlogCardComponent,
  ],
  templateUrl: './nosotros-page.html',
  styleUrl: './nosotros-page.scss',
})
export class NosotrosPage {
  private readonly whatsappContact = inject(WhatsAppContactService);

  constructor(private readonly router: Router) {}
  protected readonly articulo: BlogResumenPublico = {
    id: 1,
    title: 'Ideas de regalos personalizados',
    slug: 'ideas-de-regalos-personalizados',
    excerpt: 'Ideas para crear regalos especiales y personalizados.',
    category: 'Ideas de regalos',
    tags: ['regalos', 'personalizados'],
    cover_image: null,
    cover_image_alt: 'Regalos personalizados',
    published_at: '2026-07-13T10:00:00-05:00',
    author: 'Design Lila',
  };

  contactWhatsApp(): void {
    this.whatsappContact.contactar();
  }
  abrirtienda(): void {
    void this.router.navigate(['/tienda']);
  }
}
