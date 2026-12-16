import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { SeoDocumentService } from '../../../core/seo/seo-document.service';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="not-found">
      <p class="not-found__code">404</p>
      <h1>No encontramos esta página</h1>
      <p>La dirección puede haber cambiado o el contenido ya no está disponible.</p>
      <a routerLink="/">Volver a Design Lila</a>
    </main>
  `,
  styles: `
    .not-found {
      display: grid;
      min-height: 60vh;
      align-content: center;
      justify-items: center;
      gap: 1rem;
      padding: 3rem 1.5rem;
      text-align: center;
    }

    .not-found__code {
      margin: 0;
      color: var(--color-primary, #bd2864);
      font-size: 0.875rem;
      font-weight: 700;
      letter-spacing: 0.12em;
    }

    h1,
    p {
      margin: 0;
    }

    a {
      color: var(--color-primary, #bd2864);
      font-weight: 600;
      text-underline-offset: 0.2em;
    }

    a:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 4px;
    }
  `,
})
export class NotFoundPageComponent implements OnInit {
  private readonly title = inject(Title);
  private readonly seoDocument = inject(SeoDocumentService);

  ngOnInit(): void {
    this.title.setTitle('Página no encontrada | Design Lila');
    this.seoDocument.setPageNoIndex();
  }
}
