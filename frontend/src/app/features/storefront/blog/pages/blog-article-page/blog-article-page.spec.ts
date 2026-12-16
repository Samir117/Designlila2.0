import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import type { BlogArticuloPublico } from '../../modelos/blog-publico.models';
import { BlogPublicoService } from '../../services/blog-publico.service';
import { BlogArticlePage } from './blog-article-page';

const articulo: BlogArticuloPublico = {
  id: 21,
  title: 'Ideas hechas a mano',
  slug: 'ideas-hechas-a-mano',
  excerpt: 'Una guía de detalles personalizados.',
  content: 'Primera línea\n</script><img src=x>',
  category: 'Inspiración',
  tags: ['regalos', 'personalizados'],
  cover_image: 'https://res.cloudinary.com/designlila/image/upload/ideas.jpg',
  cover_image_alt: 'Cuaderno lila con flores',
  meta_title: 'Guía de regalos personalizados | Design Lila',
  meta_description: 'Descubre ideas de regalos hechos a mano para cada ocasión.',
  published_at: '2026-12-10T10:00:00-05:00',
  created_at: '2026-12-10T10:00:00-05:00',
  updated_at: '2026-12-10T10:00:00-05:00',
  author: 'Design Lila',
};

describe('BlogArticlePage', () => {
  let fixture: ComponentFixture<BlogArticlePage>;
  const blogService = {
    obtenerPorSlug: vi.fn(),
  };

  beforeEach(async () => {
    blogService.obtenerPorSlug.mockReset().mockReturnValue(of(articulo));

    await TestBed.configureTestingModule({
      imports: [BlogArticlePage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ slug: articulo.slug })) },
        },
        { provide: BlogPublicoService, useValue: blogService },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BlogArticlePage);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('carga el artículo y aplica sus metadatos SEO', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    const schemaScript = document.getElementById('page-structured-data');
    const schema = JSON.parse(schemaScript?.textContent ?? '{}');

    expect(blogService.obtenerPorSlug).toHaveBeenCalledWith(articulo.slug);
    expect(texto).toContain(articulo.title);
    expect(texto).toContain('</script><img src=x>');
    expect(fixture.nativeElement.querySelector('.blog-article__content img')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe(articulo.meta_title);
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(
      articulo.meta_description,
    );
    expect(TestBed.inject(Meta).getTag('property="og:image"')?.content).toBe(articulo.cover_image);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `https://www.designlila.com/blog/${articulo.slug}/`,
    );
    expect(schema['@type']).toBe('BlogPosting');
    expect(schema.headline).toBe(articulo.title);
    expect(schema.mainEntityOfPage['@id']).toBe(
      `https://www.designlila.com/blog/${articulo.slug}/`,
    );
    expect(schema.datePublished).toBe('2026-12-10T15:00:00.000Z');
    expect(schema.publisher['@id']).toBe('https://www.designlila.com/#organization');
  });
});
