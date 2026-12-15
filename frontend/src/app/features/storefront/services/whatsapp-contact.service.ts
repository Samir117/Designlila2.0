import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

const WHATSAPP_NUMBER = '573015632607';
const DEFAULT_MESSAGE = 'Hola, estoy interesad@ en un producto.';

@Injectable({ providedIn: 'root' })
export class WhatsAppContactService {
  private readonly platformId = inject(PLATFORM_ID);

  contactar(message = DEFAULT_MESSAGE): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
