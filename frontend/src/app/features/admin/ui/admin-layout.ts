import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <a class="skip-link" href="#admin-content">Saltar al contenido</a>
    <main id="admin-content" tabindex="-1">
      <router-outlet />
    </main>
  `,
  styleUrl: './admin-layout.css',
})
export class AdminLayout {}
