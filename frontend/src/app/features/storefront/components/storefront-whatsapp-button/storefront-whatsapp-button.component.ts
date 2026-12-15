import { Component, inject, input } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { WhatsAppContactService } from '../../services/whatsapp-contact.service';

@Component({
  selector: 'app-storefront-whatsapp-button',
  standalone: true,
  imports: [AppIconComponent],
  templateUrl: './storefront-whatsapp-button.component.html',
  styleUrl: './storefront-whatsapp-button.component.scss',
})
export class StorefrontWhatsAppButtonComponent {
  readonly message = input<string | undefined>(undefined);

  private readonly whatsappContact = inject(WhatsAppContactService);

  protected contactar(): void {
    const message = this.message();
    if (message) {
      this.whatsappContact.contactar(message);
      return;
    }

    this.whatsappContact.contactar();
  }
}
