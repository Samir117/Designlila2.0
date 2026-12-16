import { Component, inject } from '@angular/core';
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
export class NosotrosPage {
  private readonly whatsappContact = inject(WhatsAppContactService);

  constructor(private readonly router: Router) {}

  contactWhatsApp(): void {
    this.whatsappContact.contactar();
  }
  abrirtienda(): void {
    void this.router.navigate(['/tienda']);
  }
}
