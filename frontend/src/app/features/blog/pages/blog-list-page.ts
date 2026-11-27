import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/seo/seo.service';
import { BlogApiService, BlogPost } from '../data-access/blog-api.service';

@Component({
  selector: 'app-blog-list-page',
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `
    <section class="blog-page" aria-labelledby="blog-title">
      <header class="intro">
        <p class="eyebrow">Cuaderno Design Lila</p>
        <h1 id="blog-title">Ideas para celebrar a tu manera.</h1>
        <p>Inspiración, novedades y pequeños detalles detrás de cada creación.</p>
      </header>

      @if (loading()) {
        <p role="status">Cargando artículos…</p>
      } @else if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      } @else if (posts().length) {
        <div class="post-grid">
          @for (post of posts(); track post.id) {
            <article class="post-card">
              <a
                class="image-link"
                [routerLink]="['/blog', post.slug]"
                [attr.aria-label]="'Leer ' + post.title"
              >
                @if (post.cover_image) {
                  <img
                    [src]="post.cover_image"
                    [alt]="post.cover_image_alt || post.title"
                    width="640"
                    height="420"
                    loading="lazy"
                  />
                } @else {
                  <span class="image-placeholder" aria-hidden="true">DL</span>
                }
              </a>
              <div class="post-copy">
                @if (post.category) {
                  <p class="category">{{ post.category }}</p>
                }
                <h2>
                  <a [routerLink]="['/blog', post.slug]">{{ post.title }}</a>
                </h2>
                @if (post.excerpt) {
                  <p class="excerpt">{{ post.excerpt }}</p>
                }
                <div class="byline">
                  <span>{{ post.author }}</span>
                  @if (post.published_at) {
                    <time [attr.datetime]="post.published_at">{{
                      post.published_at | date: 'dd/MM/yyyy'
                    }}</time>
                  }
                </div>
                <a class="read-link" [routerLink]="['/blog', post.slug]"
                  >Leer artículo <span aria-hidden="true">→</span></a
                >
              </div>
            </article>
          }
        </div>
        @if (page() * 12 < total()) {
          <button type="button" class="load-more" [disabled]="loadingMore()" (click)="loadMore()">
            {{ loadingMore() ? 'Cargando…' : 'Ver más artículos' }}
          </button>
        }
      } @else {
        <div class="empty">
          <p>Estamos preparando nuevas historias.</p>
        </div>
      }
    </section>
  `,
  styles: `
    .blog-page {
      width: min(1120px, calc(100% - 40px));
      margin: 0 auto;
      padding: clamp(42px, 8vw, 92px) 0;
    }
    .intro {
      max-width: 760px;
      margin: 0 auto 54px;
      text-align: center;
    }
    .eyebrow,
    .category {
      color: var(--color-accent);
      font-size: 0.84rem;
      font-weight: 750;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    h1 {
      margin: 12px 0 16px;
      color: var(--color-heading);
      font: 500 clamp(2.6rem, 6vw, 5rem)/1.04 var(--font-display);
      letter-spacing: -0.035em;
    }
    .intro > p:last-child {
      max-width: 560px;
      margin: 0 auto;
      color: var(--color-body-muted);
      font-size: 1.08rem;
      line-height: 1.6;
    }
    .post-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 28px;
    }
    .post-card {
      overflow: hidden;
      border: 1px solid var(--color-border);
      border-radius: 18px;
      background: var(--color-background);
    }
    .image-link {
      display: block;
      height: 230px;
      background: var(--color-lilac-light);
    }
    .image-link img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .image-placeholder {
      display: grid;
      width: 100%;
      height: 100%;
      place-items: center;
      color: var(--color-accent);
      font: 500 4rem var(--font-display);
    }
    .post-copy {
      padding: 20px;
    }
    .category {
      margin: 0 0 8px;
      font-size: 0.75rem;
    }
    h2 {
      margin: 0;
      color: var(--color-heading);
      font: 500 1.65rem/1.18 var(--font-display);
    }
    h2 a {
      color: inherit;
      text-decoration: none;
    }
    h2 a:hover {
      color: var(--color-accent);
    }
    .excerpt {
      color: var(--color-body-muted);
      line-height: 1.6;
    }
    .byline {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 14px;
      margin: 18px 0 14px;
      color: var(--color-body-muted);
      font-size: 0.85rem;
    }
    .read-link {
      color: var(--color-accent);
      font-weight: 700;
      text-decoration: none;
    }
    .read-link span {
      display: inline-block;
      transition: transform 0.18s ease;
    }
    .read-link:hover span {
      transform: translateX(4px);
    }
    .load-more {
      display: block;
      min-height: 44px;
      margin: 36px auto 0;
      padding: 10px 20px;
      border: 1px solid var(--color-accent);
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--color-accent);
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .load-more:disabled {
      opacity: 0.6;
    }
    .empty {
      padding: 42px;
      border: 1px dashed var(--color-border);
      border-radius: 18px;
      color: var(--color-body-muted);
      text-align: center;
    }
    .error {
      color: var(--color-danger);
      text-align: center;
    }
    @media (max-width: 850px) {
      .post-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;
      }
    }
    @media (max-width: 560px) {
      .blog-page {
        width: min(100% - 28px, 480px);
      }
      .post-grid {
        grid-template-columns: 1fr;
      }
      .intro {
        margin-bottom: 36px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .read-link span {
        transition: none;
      }
    }
  `,
})
export class BlogListPage {
  private readonly blog = inject(BlogApiService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly posts = signal<BlogPost[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly error = signal('');
  readonly page = signal(1);
  readonly total = signal(0);

  constructor() {
    this.seo.apply(
      {
        title: 'Ideas y novedades | Blog Design Lila',
        description: 'Inspiración, novedades e historias detrás de las creaciones de Design Lila.',
        indexable: false,
        canonicalPath: '/blog',
      },
      '/blog',
    );
    this.loadPage(1);
  }

  loadMore(): void {
    if (this.loadingMore()) return;
    this.loadingMore.set(true);
    this.loadPage(this.page() + 1);
  }

  private loadPage(page: number): void {
    this.blog
      .getPublicPosts(page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.posts.update((posts) => (page === 1 ? result.items : [...posts, ...result.items]));
          this.page.set(page);
          this.total.set(result.pagination.total);
          this.loading.set(false);
          this.loadingMore.set(false);
        },
        error: () => {
          this.error.set('No se pudieron cargar los artículos. Intenta de nuevo más tarde.');
          this.loading.set(false);
          this.loadingMore.set(false);
        },
      });
  }
}
