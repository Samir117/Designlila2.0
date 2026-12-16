import { DatePipe, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, finalize, map, of, switchMap, tap } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import type { BlogArticuloPublico } from '../../modelos/blog-publico.models';
import { BlogPublicoService } from '../../services/blog-publico.service';

const DESCRIPCION_BLOG = 'Ideas, guías e inspiración desde el taller de Design Lila.';

@Component({
  selector: 'app-blog-article-page',
  standalone: true,
  imports: [RouterLink, DatePipe, AppButtonComponent, AppErrorMessageComponent, AppSkeletonComponent],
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
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('slug')),
        distinctUntilChanged(),
        tap(() => {
          this.articulo.set(null);
          this.error.set(null);
          this.actualizarMetadatosBase();
        }),
        switchMap((slug) => {
          if (!slug || !isPlatformBrowser(this.platformId)) {
            this.cargando.set(false);
            return of(null);
          }

          this.cargando.set(true);
          return this.blogService.obtenerPorSlug(slug).pipe(
            catchError((error: unknown) => {
              this.error.set(this.mensajeDeCarga(error));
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
    this.meta.updateTag({ name: 'description', content: DESCRIPCION_BLOG });
    this.meta.updateTag({ property: 'og:type', content: 'article' });
    this.meta.updateTag({ property: 'og:title', content: 'Blog | Design Lila' });
    this.meta.updateTag({ property: 'og:description', content: DESCRIPCION_BLOG });
    this.meta.updateTag({ name: 'author', content: 'Design Lila' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary' });
    this.meta.updateTag({ name: 'twitter:title', content: 'Blog | Design Lila' });
    this.meta.updateTag({ name: 'twitter:description', content: DESCRIPCION_BLOG });
    this.meta.removeTag('property="og:image"');
    this.meta.removeTag('property="article:published_time"');
    this.meta.removeTag('name="keywords"');
  }

  private actualizarMetadatosArticulo(articulo: BlogArticuloPublico): void {
    const titulo =
      articulo.meta_title?.trim() || `${articulo.title} | Blog Design Lila`;
    const descripcion =
      articulo.meta_description?.trim() ||
      articulo.excerpt?.trim() ||
      articulo.content.replace(/\s+/g, ' ').trim().slice(0, 160);

    this.title.setTitle(titulo);
    this.meta.updateTag({ name: 'description', content: descripcion });
    this.meta.updateTag({ name: 'author', content: articulo.author });
    this.meta.updateTag({ property: 'og:type', content: 'article' });
    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: descripcion });
    this.meta.updateTag({ name: 'twitter:title', content: titulo });
    this.meta.updateTag({ name: 'twitter:description', content: descripcion });
    this.meta.updateTag({
      name: 'twitter:card',
      content: articulo.cover_image ? 'summary_large_image' : 'summary',
    });

    if (articulo.cover_image) {
      this.meta.updateTag({
        property: 'og:image',
        content: this.urlImagenAbsoluta(articulo.cover_image),
      });
    }
    if (articulo.published_at) {
      this.meta.updateTag({
        property: 'article:published_time',
        content: articulo.published_at,
      });
    }
    if (articulo.tags.length > 0) {
      this.meta.updateTag({ name: 'keywords', content: articulo.tags.join(', ') });
    }
  }

  private urlImagenAbsoluta(imagen: string): string {
    const origen = this.document.location?.origin;
    if (!origen) return imagen;

    try {
      return new URL(imagen, origen).href;
    } catch {
      return imagen;
    }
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
