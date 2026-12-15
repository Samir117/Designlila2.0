import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { StorefrontFooterComponent } from '../../components/storefront-footer/storefront-footer.component';
import { StorefrontNavbarComponent } from '../../components/storefront-navbar/storefront-navbar.component';
import { StorefrontWhatsAppButtonComponent } from '../../components/storefront-whatsapp-button/storefront-whatsapp-button.component';

@Component({
  selector: 'app-storefront-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    StorefrontFooterComponent,
    StorefrontNavbarComponent,
    StorefrontWhatsAppButtonComponent,
  ],
  templateUrl: './storefront-layout.component.html',
  styleUrl: './storefront-layout.component.scss',
})
export class StorefrontLayoutComponent {}
