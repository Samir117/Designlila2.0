import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from '../../../shared/ui/navbar.component/navbar.component';

@Component({
  selector: 'app-storefront-layout',
  standalone: true,
  imports: [NavbarComponent, RouterOutlet],
  template: `
    <a class="skip-link" href="#main-content">Saltar al contenido</a>
    <div class="storefront">
      <app-navbar />
      <main id="main-content" tabindex="-1">
        <router-outlet />
      </main>
      <footer class="site-footer">
        <p>Detalles hechos para celebrar.</p>
        <span>Design Lila · Colombia</span>
      </footer>
    </div>
  `,
  styleUrl: './storefront-layout.css',
})
export class StorefrontLayout {}
