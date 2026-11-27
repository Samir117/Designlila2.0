import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { SeoService } from '../../../core/seo/seo.service';
import { BlogApiService, BlogPost } from '../data-access/blog-api.service';

@Component({
  selector: 'app-blog-post-page',
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `
    @if (loading()) {
      <p class="feedback" role="status">Cargando artículo…</p>
    } @else if (error()) {
      <section class="feedback error" aria-labelledby="post-error-title">
        <p class="eyebrow">Blog</p>
        <h1 id="post-error-title">No encontramos este artículo.</h1>
        <p>{{ error() }}</p>
        <a routerLink="/blog">Volver al blog</a>
      </section>
    } @else if (post(); as article) {
      <article class="article">
        <a class="back-link" routerLink="/blog">← Todas las historias</a>
        <header class="article-header">
          @if (article.category) {
            <p class="eyebrow">{{ article.category }}</p>
          }
          <h1>{{ article.title }}</h1>
          @if (article.excerpt) {
            <p class="excerpt">{{ article.excerpt }}</p>
          }
          <div class="byline">
            <span>Por {{ article.author }}</span>
            @if (article.published_at) {
              <time [attr.datetime]="article.published_at">{{
                article.published_at | date: 'dd/MM/yyyy'
              }}</time>
            }
          </div>
        </header>
        @if (article.cover_image) {
          <figure class="cover">
            <img [src]="article.cover_image" [alt]="article.cover_image_alt || article.title" />
          </figure>
        }
        <div class="article-content">{{ article.content }}</div>
        @if (article.tags.length) {
          <footer class="tags" aria-label="Etiquetas">
            @for (tag of article.tags; track tag) {
              <span>{{ tag }}</span>
            }
          </footer>
        }
      </article>
    }
  `,
  styles: `
    .article {
      width: min(820px, calc(100% - 40px));
      margin: 0 auto;
      padding: 36px 0 90px;
    }
    .back-link {
      display: inline-block;
      margin-bottom: 34px;
      color: var(--color-accent);
      font-weight: 700;
      text-decoration: none;
    }
    .article-header {
      max-width: 760px;
      margin: 0 auto 34px;
      text-align: center;
    }
    .eyebrow {
      margin: 0 0 12px;
      color: var(--color-accent);
      font-size: 0.84rem;
      font-weight: 750;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    h1 {
      margin: 0;
      color: var(--color-heading);
      font: 500 clamp(2.4rem, 6vw, 4.7rem)/1.04 var(--font-display);
      letter-spacing: -0.03em;
    }
    .excerpt {
      max-width: 650px;
      margin: 20px auto;
      color: var(--color-body-muted);
      font-size: 1.16rem;
      line-height: 1.65;
    }
    .byline {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 8px 18px;
      color: var(--color-body-muted);
      font-size: 0.9rem;
    }
    .cover {
      overflow: hidden;
      margin: 0 0 40px;
      border-radius: 20px;
      background: var(--color-lilac-light);
    }
    .cover img {
      display: block;
      width: 100%;
      max-height: 540px;
      object-fit: cover;
    }
    .article-content {
      color: var(--color-body);
      font-size: 1.08rem;
      line-height: 1.85;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 34px;
      padding-top: 20px;
      border-top: 1px solid var(--color-border);
    }
    .tags span {
      padding: 6px 11px;
      border-radius: var(--radius-pill);
      background: var(--color-accent-soft);
      color: var(--color-accent);
      font-size: 0.87rem;
    }
    .feedback {
      width: min(720px, calc(100% - 40px));
      margin: 0 auto;
      padding: 90px 0;
      text-align: center;
    }
    .feedback h1 {
      font-size: clamp(2rem, 5vw, 3.5rem);
    }
    .feedback a {
      color: var(--color-accent);
      font-weight: 700;
    }
    .error {
      color: var(--color-danger);
    }
    @media (max-width: 600px) {
      .article {
        width: calc(100% - 28px);
        padding-top: 24px;
      }
      .cover {
        margin-bottom: 28px;
        border-radius: 13px;
      }
      .article-content {
        font-size: 1rem;
      }
    }
  `,
})
export class BlogPostPage {
  private readonly route = inject(ActivatedRoute);
  private readonly blog = inject(BlogApiService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly post = signal<BlogPost | null>(null);

  constructor() {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const slug = params.get('slug') ?? '';
          this.loading.set(true);
          this.error.set('');
          this.post.set(null);
          return this.blog.getPublicPost(slug).pipe(
            catchError((error: unknown) => {
              this.error.set(
                error instanceof Error ? error.message : 'El artículo no está disponible.',
              );
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((post) => {
        this.loading.set(false);
        if (!post) {
          this.seo.apply(
            {
              title: 'Artículo no disponible | Blog Design Lila',
              description: 'El artículo solicitado no está disponible.',
              indexable: false,
            },
            this.route.snapshot.url.map((segment) => segment.path).join('/'),
          );
          return;
        }

        this.post.set(post);
        this.seo.apply(
          {
            title: post.meta_title || `${post.title} | Blog Design Lila`,
            description: post.meta_description || post.excerpt || undefined,
            image: post.cover_image || undefined,
            indexable: false,
            canonicalPath: `/blog/${post.slug}`,
          },
          `/blog/${post.slug}`,
        );
      });
  }
}
