import { Component } from '@angular/core';
import { BlogCardComponent } from '../components/blog-card/blog-card.component';
import type { BlogResumenPublico } from '../modelos/blog-publico.models';

@Component({
  selector: 'app-blog-page',
  standalone: true,
  imports: [BlogCardComponent],
  templateUrl: './blog-page.html',
  styleUrl: './blog-page.scss',
})
export class BlogPage {
  protected readonly articulos: BlogResumenPublico[] = [
    {
      id: 1,
      title: 'Ideas de regalos personalizados',
      slug: 'ideas-de-regalos-personalizados',
      excerpt:
        '¿Buscas regalos personalizados en Barranquilla? En Design Lila diseñamos tazas, agendas y papelería creativa para hacer tus momentos inolvidables.',
      category: 'Ideas de regalos',
      tags: ['regalos', 'personalizados'],
      cover_image: null,
      cover_image_alt: 'Ideas de regalos personalizados de Design Lila',
      published_at: '2026-07-13T10:00:00-05:00',
      author: 'Design Lila',
    },
    {
      id: 2,
      title: 'Ideas de regalos personalizados',
      slug: 'regalos-personalizados-para-toda-ocasion',
      excerpt:
        '¿Buscas regalos personalizados en Barranquilla? En Design Lila diseñamos tazas, agendas y papelería creativa para hacer tus momentos inolvidables.',
      category: 'Ideas de regalos',
      tags: ['regalos', 'papelería'],
      cover_image: null,
      cover_image_alt: 'Regalos personalizados de Design Lila',
      published_at: '2026-07-13T10:00:00-05:00',
      author: 'Design Lila',
    },
    {
      id: 3,
      title: 'Ideas de regalos personalizados',
      slug: 'detalles-personalizados-para-sorprender',
      excerpt:
        '¿Buscas regalos personalizados en Barranquilla? En Design Lila diseñamos tazas, agendas y papelería creativa para hacer tus momentos inolvidables.',
      category: 'Ideas de regalos',
      tags: ['regalos', 'inspiración'],
      cover_image: null,
      cover_image_alt: 'Detalles personalizados de Design Lila',
      published_at: '2026-07-13T10:00:00-05:00',
      author: 'Design Lila',
    },
  ];
}
