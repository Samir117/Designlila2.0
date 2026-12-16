import { DatePipe, isPlatformBrowser, isPlatformServer } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  of,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { SeoDocumentService } from '../../../../../core/seo/seo-document.service';
import {
  absoluteSeoUrl,
  canonicalSiteUrl,
  ORGANIZATION_SCHEMA_ID,
  schemaDateTime,
} from '../../../../../core/seo/site-seo';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import type { BlogArticuloPublico } from '../../modelos/blog-publico.models';
import { BlogPublicoService } from '../../services/blog-publico.service';

const DESCRIPCION_BLOG = 'Ideas, guías e inspiración desde el taller de Design Lila.';

@Component({
  selector: 'app-blog-article-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    AppButtonComponent,
    AppErrorMessageComponent,
    AppSkeletonComponent,
  ],
  templateUrl: './blog-article-page.html',
  styleUrl: './blog-article-page.scss',
})
export class BlogArticlePage implements OnInit {
  protected readonly articulo = signal<BlogArticuloPublico | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  private readonly route = inject(ActivatedRoute);
  private readonly blogService = inject(BlogPublicoService);
  private readonly errorService = inject(MensajeErrorService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.seoDocument.clearPageMetadata());

    this.route.paramMap
      .pipe(
        map((params) => params.get('slug')),
        distinctUntilChanged(),
        tap(() => {
          this.articulo.set(null);
          this.error.set(null);
          this.seoDocument.clearPageMetadata();
          this.actualizarMetadatosBase();
        }),
        switchMap((slug) => {
          if (!slug) {
            this.cargando.set(false);
            return of(null);
          }

          this.cargando.set(true);
          return this.blogService.obtenerPorSlug(slug).pipe(
            catchError((error: unknown) => {
              this.error.set(this.mensajeDeCarga(error));
              if (isPlatformServer(this.platformId)) return throwError(() => error);
              return of(null);
            }),
            finalize(() => this.cargando.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((articulo) => {
        this.articulo.set(articulo);
        if (articulo) this.actualizarMetadatosArticulo(articulo);
      });
  }

  protected reintentar(): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) return;

    this.articulo.set(null);
    this.error.set(null);
    this.cargando.set(true);
    this.blogService
      .obtenerPorSlug(slug)
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (articulo) => {
          this.articulo.set(articulo);
          this.actualizarMetadatosArticulo(articulo);
        },
        error: (error: unknown) => this.error.set(this.mensajeDeCarga(error)),
      });
  }

  private actualizarMetadatosBase(): void {
    this.title.setTitle('Blog | Design Lila');
    this.seoDocument.clearPageRobots();
    this.meta.updateTag({ name: 'description', content: DESCRIPCION_BLOG });
    this.meta.updateTag({ property: 'og:type', content: 'article' });
    this.meta.updateTag({ property: 'og:title', content: 'Blog | Design Lila' });
    this.meta.updateTag({ property: 'og:description', content: DESCRIPCION_BLOG });
    this.meta.updateTag({ name: 'author', content: 'Design Lila' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary' });
    this.meta.updateTag({ name: 'twitter:title', content: 'Blog | Design Lila' });
    this.meta.updateTag({ name: 'twitter:description', content: DESCRIPCION_BLOG });
    this.meta.removeTag('property="og:image"');
    this.meta.removeTag('property="og:url"');
    this.meta.removeTag('property="article:published_time"');
    this.meta.removeTag('name="keywords"');
    this.meta.removeTag('name="twitter:image"');
  }

  private actualizarMetadatosArticulo(articulo: BlogArticuloPublico): void {
    const titulo = articulo.meta_title?.trim() || `${articulo.title} | Blog Design Lila`;
    const descripcion =
      articulo.meta_description?.trim() ||
      articulo.excerpt?.trim() ||
      articulo.content.replace(/\s+/g, ' ').trim().slice(0, 160);
    const url = canonicalSiteUrl(`/blog/${encodeURIComponent(articulo.slug)}`);
    const imagen = absoluteSeoUrl(articulo.cover_image);
    const fechaPublicacion = schemaDateTime(articulo.published_at);
    const fechaModificacion = schemaDateTime(articulo.updated_at);

    this.title.setTitle(titulo);
    this.meta.updateTag({ name: 'description', content: descripcion });
    this.meta.updateTag({ name: 'author', content: articulo.author });
    this.meta.updateTag({ property: 'og:type', content: 'article' });
    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: descripcion });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ name: 'twitter:title', content: titulo });
    this.meta.updateTag({ name: 'twitter:description', content: descripcion });
    this.meta.updateTag({
      name: 'twitter:card',
      content: imagen ? 'summary_large_image' : 'summary',
    });

    if (imagen) {
      this.meta.updateTag({
        property: 'og:image',
        content: imagen,
      });
      this.meta.updateTag({ name: 'twitter:image', content: imagen });
    }
    if (fechaPublicacion) {
      this.meta.updateTag({
        property: 'article:published_time',
        content: fechaPublicacion,
      });
    }
    if (articulo.tags.length > 0) {
      this.meta.updateTag({ name: 'keywords', content: articulo.tags.join(', ') });
    }

    this.seoDocument.setCanonicalUrl(url);
    this.seoDocument.setStructuredData({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${url}#blogposting`,
      url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      headline: articulo.title,
      ...(descripcion ? { description: descripcion } : {}),
      ...(imagen ? { image: [imagen] } : {}),
      ...(articulo.author.trim()
        ? { author: { '@type': 'Person', name: articulo.author.trim() } }
        : {}),
      publisher: { '@id': ORGANIZATION_SCHEMA_ID },
      inLanguage: 'es-CO',
      ...(articulo.category?.trim() ? { articleSection: articulo.category.trim() } : {}),
      ...(articulo.tags.length > 0 ? { keywords: articulo.tags } : {}),
      ...(fechaPublicacion ? { datePublished: fechaPublicacion } : {}),
      ...(fechaModificacion ? { dateModified: fechaModificacion } : {}),
    });
  }

  private mensajeDeCarga(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'No encontramos este artículo. Puede que ya no esté publicado.';
    }

    return this.errorService.obtener(error, {
      conexion: 'No se pudo cargar el artículo. Verifica tu conexión e inténtalo de nuevo.',
      servidor: 'No se pudo cargar el artículo. Inténtalo más tarde.',
      generico: 'No se pudo cargar el artículo. Inténtalo de nuevo.',
    });
  }
}
