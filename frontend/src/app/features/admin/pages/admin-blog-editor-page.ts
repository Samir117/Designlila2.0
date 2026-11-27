import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  BlogApiService,
  BlogPost,
  BlogPostDraft,
  BlogStatus,
} from '../../blog/data-access/blog-api.service';

type EditorTab = 'contenido' | 'organizacion' | 'seo' | 'publicacion';

function blankDraft(): BlogPostDraft {
  return {
    title: '',
    slug: '',
    excerpt: null,
    content: '',
    category: null,
    tags: [],
    cover_image: null,
    cover_image_alt: null,
    meta_title: null,
    meta_description: null,
    status: 'borrador',
    published_at: null,
  };
}

@Component({
  selector: 'app-admin-blog-editor-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section aria-labelledby="editor-title">
      <a class="back-link" routerLink="/admin/blog">← Volver a artículos</a>
      <div class="page-heading">
        <div>
          <p class="eyebrow">Blog · {{ postId() ? 'Edición' : 'Nuevo artículo' }}</p>
          <h1 id="editor-title">{{ postId() ? 'Editar artículo' : 'Escribir artículo' }}</h1>
          <p>Guarda como borrador o publica cuando esté listo.</p>
        </div>
        @if (draft.title) {
          <span class="state">{{ statusLabel(draft.status) }}</span>
        }
      </div>

      @if (message()) {
        <p class="success" role="status">{{ message() }}</p>
      }
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
      @if (loading()) {
        <p role="status">Cargando artículo…</p>
      } @else {
        <form class="editor" (ngSubmit)="save('borrador', articleForm)" #articleForm="ngForm">
          <div class="tabs" role="tablist" aria-label="Configuración del artículo">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeTab() === 'contenido'"
              [class.active]="activeTab() === 'contenido'"
              (click)="activeTab.set('contenido')"
            >
              Contenido
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeTab() === 'organizacion'"
              [class.active]="activeTab() === 'organizacion'"
              (click)="activeTab.set('organizacion')"
            >
              Organización
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeTab() === 'seo'"
              [class.active]="activeTab() === 'seo'"
              (click)="activeTab.set('seo')"
            >
              SEO
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeTab() === 'publicacion'"
              [class.active]="activeTab() === 'publicacion'"
              (click)="activeTab.set('publicacion')"
            >
              Publicación
            </button>
          </div>

          @if (activeTab() === 'contenido') {
            <section class="tab-panel" role="tabpanel" aria-label="Contenido">
              <label class="field"
                >Título
                <input
                  name="title"
                  required
                  maxlength="200"
                  [(ngModel)]="draft.title"
                  (ngModelChange)="titleChanged()"
                  placeholder="Una idea que vale la pena compartir"
                />
              </label>
              <label class="field"
                >Resumen
                <textarea
                  name="excerpt"
                  maxlength="500"
                  rows="3"
                  [ngModel]="draft.excerpt ?? ''"
                  (ngModelChange)="draft.excerpt = $event || null"
                  placeholder="Una introducción breve para el listado del blog"
                ></textarea>
              </label>
              <label class="field"
                >Texto del artículo
                <textarea
                  name="content"
                  rows="16"
                  maxlength="1000000"
                  [(ngModel)]="draft.content"
                  placeholder="Escribe el artículo. Se respetarán los saltos de línea al mostrarlo."
                ></textarea>
                <small
                  >Editor de texto sencillo: por ahora no admite formato enriquecido ni carga de
                  archivos.</small
                >
              </label>
              <div class="fields">
                <label class="field"
                  >Imagen de portada (URL HTTPS o ruta del sitio)
                  <input
                    name="coverImage"
                    maxlength="500"
                    [ngModel]="draft.cover_image ?? ''"
                    (ngModelChange)="draft.cover_image = $event || null"
                    placeholder="/uploads/blog/portada.jpg"
                  />
                </label>
                <label class="field"
                  >Texto alternativo de portada
                  <input
                    name="coverAlt"
                    maxlength="255"
                    [ngModel]="draft.cover_image_alt ?? ''"
                    (ngModelChange)="draft.cover_image_alt = $event || null"
                  />
                </label>
              </div>
              @if (draft.cover_image) {
                <img
                  class="cover-preview"
                  [src]="draft.cover_image"
                  [alt]="draft.cover_image_alt || 'Vista previa de portada'"
                />
              }
            </section>
          }

          @if (activeTab() === 'organizacion') {
            <section class="tab-panel fields" role="tabpanel" aria-label="Organización">
              <label class="field"
                >URL del artículo
                <span class="slug-field"
                  ><span>/blog/</span
                  ><input
                    name="slug"
                    required
                    maxlength="220"
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    [(ngModel)]="draft.slug"
                    (ngModelChange)="slugManuallyEdited = true"
                /></span>
                <small
                  >Usa letras minúsculas, números y guiones. Cambiar una URL publicada puede romper
                  enlaces existentes.</small
                >
              </label>
              <label class="field"
                >Categoría
                <input
                  name="category"
                  maxlength="120"
                  [ngModel]="draft.category ?? ''"
                  (ngModelChange)="draft.category = $event || null"
                  placeholder="Ideas, novedades…"
                />
              </label>
              <label class="field"
                >Etiquetas
                <input
                  name="tags"
                  [(ngModel)]="tagsText"
                  placeholder="personalización, regalos, ideas"
                />
                <small>Separa las etiquetas con comas.</small>
              </label>
            </section>
          }

          @if (activeTab() === 'seo') {
            <section class="tab-panel fields" role="tabpanel" aria-label="SEO">
              <label class="field"
                >Título SEO
                <input
                  name="metaTitle"
                  maxlength="255"
                  [ngModel]="draft.meta_title ?? ''"
                  (ngModelChange)="draft.meta_title = $event || null"
                />
              </label>
              <label class="field"
                >Descripción SEO
                <textarea
                  name="metaDescription"
                  maxlength="320"
                  rows="3"
                  [ngModel]="draft.meta_description ?? ''"
                  (ngModelChange)="draft.meta_description = $event || null"
                ></textarea>
              </label>
              <p class="note wide">
                Las páginas del blog se mantienen en noindex mientras se revisa la migración SEO del
                sitio.
              </p>
            </section>
          }

          @if (activeTab() === 'publicacion') {
            <section class="tab-panel fields" role="tabpanel" aria-label="Publicación">
              <div class="publication-choice wide">
                <label class="choice">
                  <input
                    type="radio"
                    name="publicationMode"
                    value="borrador"
                    [(ngModel)]="publicationMode"
                  />
                  <span
                    ><strong>Guardar borrador</strong
                    ><small>Solo visible para el equipo.</small></span
                  >
                </label>
                <label class="choice">
                  <input
                    type="radio"
                    name="publicationMode"
                    value="publicado"
                    [(ngModel)]="publicationMode"
                  />
                  <span
                    ><strong>Publicar ahora</strong><small>Visible en el blog público.</small></span
                  >
                </label>
                <label class="choice">
                  <input
                    type="radio"
                    name="publicationMode"
                    value="programado"
                    [(ngModel)]="publicationMode"
                  />
                  <span
                    ><strong>Programar</strong
                    ><small>Se hará visible al llegar la fecha.</small></span
                  >
                </label>
              </div>
              @if (publicationMode === 'programado') {
                <label class="field"
                  >Fecha y hora
                  <input
                    name="publishedAt"
                    type="datetime-local"
                    required
                    [(ngModel)]="scheduledAt"
                  />
                </label>
              }
              @if (draft.published_at) {
                <p class="note wide">Fecha de publicación registrada: {{ draft.published_at }}</p>
              }
            </section>
          }

          <div class="actions">
            <button
              type="button"
              class="secondary"
              [disabled]="saving()"
              (click)="save('borrador', articleForm)"
            >
              {{ saving() ? 'Guardando…' : 'Guardar borrador' }}
            </button>
            <button
              type="button"
              class="primary"
              [disabled]="saving() || articleForm.invalid"
              (click)="save('publicado', articleForm)"
            >
              {{ saving() ? 'Guardando…' : 'Publicar ahora' }}
            </button>
            @if (publicationMode === 'programado') {
              <button
                type="button"
                class="primary"
                [disabled]="saving() || articleForm.invalid || !scheduledAt"
                (click)="save('programado', articleForm)"
              >
                Programar
              </button>
            }
          </div>
        </form>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    h1 {
      margin: 0.1em 0;
      color: var(--color-heading);
      font: 500 clamp(2rem, 5vw, 3rem) var(--font-display);
    }
    .eyebrow {
      margin: 0;
      color: var(--color-accent);
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .back-link {
      display: inline-block;
      margin-bottom: 18px;
      color: var(--color-accent);
      text-decoration: none;
      font-weight: 650;
    }
    .page-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 22px;
    }
    .page-heading p:not(.eyebrow) {
      margin: 0.45em 0 0;
    }
    .state {
      padding: 7px 12px;
      border-radius: var(--radius-pill);
      background: var(--color-accent-soft);
      color: var(--color-accent);
      font-weight: 700;
    }
    .editor {
      overflow: hidden;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-background);
    }
    .tabs {
      display: flex;
      gap: 4px;
      overflow-x: auto;
      padding: 10px 14px 0;
      border-bottom: 1px solid var(--color-border);
      background: var(--color-secondary);
    }
    .tabs button {
      min-height: 46px;
      padding: 10px 15px;
      border: 0;
      border-bottom: 3px solid transparent;
      background: transparent;
      color: var(--color-body-muted);
      font: inherit;
      font-weight: 650;
      white-space: nowrap;
      cursor: pointer;
    }
    .tabs button.active {
      border-bottom-color: var(--color-accent);
      color: var(--color-accent);
    }
    .tab-panel {
      display: grid;
      gap: 18px;
      padding: 24px;
    }
    .fields {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .field {
      display: grid;
      align-content: start;
      gap: 7px;
      font-weight: 650;
    }
    input,
    textarea {
      width: 100%;
      min-height: 43px;
      padding: 10px 12px;
      border: 1px solid var(--color-border);
      border-radius: 9px;
      background: var(--color-background);
      color: var(--color-body);
      font: inherit;
      font-weight: 400;
    }
    textarea {
      resize: vertical;
      line-height: 1.55;
    }
    small {
      color: var(--color-body-muted);
      font-size: 0.88rem;
      font-weight: 400;
      line-height: 1.45;
    }
    .wide {
      grid-column: 1/-1;
    }
    .slug-field {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--color-body-muted);
    }
    .cover-preview {
      display: block;
      max-width: min(100%, 520px);
      max-height: 320px;
      border-radius: 12px;
      object-fit: cover;
    }
    .note {
      margin: 0;
      padding: 12px 14px;
      border-radius: 10px;
      background: var(--color-secondary);
      color: var(--color-body-muted);
    }
    .publication-choice {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    .choice {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 16px;
      border: 1px solid var(--color-border);
      border-radius: 12px;
      cursor: pointer;
    }
    .choice input {
      width: 18px;
      min-height: 18px;
      margin: 2px 0 0;
      accent-color: var(--color-accent);
    }
    .choice span {
      display: grid;
      gap: 5px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding: 0 24px 24px;
    }
    button.primary,
    .secondary {
      min-height: 42px;
      padding: 9px 16px;
      border: 1px solid var(--color-accent);
      border-radius: var(--radius-pill);
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    button.primary {
      background: var(--color-accent);
      color: var(--color-background);
    }
    .secondary {
      background: transparent;
      color: var(--color-accent);
    }
    button:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }
    .error {
      color: var(--color-danger);
    }
    .success {
      color: var(--color-success);
    }
    @media (max-width: 700px) {
      .page-heading {
        align-items: flex-start;
        flex-direction: column;
      }
      .fields,
      .publication-choice {
        grid-template-columns: 1fr;
      }
      .wide {
        grid-column: auto;
      }
      .tab-panel {
        padding: 18px;
      }
      .actions {
        padding: 0 18px 18px;
      }
    }
  `,
})
export class AdminBlogEditorPage {
  private readonly blog = inject(BlogApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly activeTab = signal<EditorTab>('contenido');
  readonly postId = signal<number | null>(null);

  @ViewChild('articleForm') private articleForm?: NgForm;

  draft = blankDraft();
  tagsText = '';
  scheduledAt = '';
  publicationMode: BlogStatus = 'borrador';
  slugManuallyEdited = false;

  constructor() {
    const rawId = this.route.snapshot.paramMap.get('id');
    if (rawId) {
      const id = Number(rawId);
      if (!Number.isInteger(id) || id < 1) {
        void this.router.navigate(['/admin/blog']);
        return;
      }
      this.postId.set(id);
      this.loadPost(id);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  confirmBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.articleForm?.dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  titleChanged(): void {
    if (!this.slugManuallyEdited) {
      this.draft.slug = this.toSlug(this.draft.title);
    }
  }

  statusLabel(status: BlogStatus): string {
    return status === 'publicado'
      ? 'Publicado'
      : status === 'programado'
        ? 'Programado'
        : 'Borrador';
  }

  save(status: BlogStatus, form: NgForm): void {
    if (this.saving()) return;
    if (!this.draft.title.trim()) {
      this.error.set('Escribe un título para el artículo.');
      this.activeTab.set('contenido');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(this.draft.slug)) {
      this.error.set('Revisa la URL del artículo: usa minúsculas, números y guiones.');
      this.activeTab.set('organizacion');
      return;
    }
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.error.set('Revisa los campos obligatorios antes de guardar.');
      this.activeTab.set('contenido');
      return;
    }
    if (status === 'programado' && !this.scheduledAt) {
      this.error.set('Elige la fecha y hora para programar la publicación.');
      this.activeTab.set('publicacion');
      return;
    }
    if (status !== 'borrador' && !this.draft.content.trim()) {
      this.error.set('Agrega el contenido antes de publicar o programar el artículo.');
      this.activeTab.set('contenido');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    const draft: BlogPostDraft = {
      ...this.draft,
      title: this.draft.title.trim(),
      slug: this.draft.slug.trim(),
      content: this.draft.content,
      category: this.draft.category?.trim() || null,
      tags: this.tagsText
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      status,
      published_at: status === 'programado' ? this.scheduledAt : null,
    };

    this.blog
      .savePost(draft, this.postId() ?? undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (post) => {
          this.saving.set(false);
          this.draft = { ...draft, published_at: post.published_at };
          this.publicationMode = status;
          this.postId.set(post.id);
          form.control.markAsPristine();
          this.message.set(
            status === 'publicado'
              ? 'Artículo publicado.'
              : status === 'programado'
                ? 'Artículo programado.'
                : 'Borrador guardado.',
          );
          if (!this.route.snapshot.paramMap.has('id')) {
            void this.router.navigate(['/admin/blog', post.id, 'edit'], {
              replaceUrl: true,
              state: { savedMessage: this.message() },
            });
          }
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.error.set(
            error instanceof HttpErrorResponse
              ? (error.error?.error?.message ?? 'No se pudo guardar el artículo.')
              : error instanceof Error
                ? error.message
                : 'No se pudo guardar el artículo.',
          );
        },
      });
  }

  private loadPost(id: number): void {
    this.loading.set(true);
    this.blog
      .getAdminPost(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (post) => {
          this.draft = {
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt,
            content: post.content ?? '',
            category: post.category,
            tags: post.tags,
            cover_image: post.cover_image,
            cover_image_alt: post.cover_image_alt,
            meta_title: post.meta_title ?? null,
            meta_description: post.meta_description ?? null,
            status: post.status ?? 'borrador',
            published_at: post.published_at,
          };
          this.tagsText = post.tags.join(', ');
          this.publicationMode = post.status ?? 'borrador';
          this.scheduledAt = this.toDateTimeLocal(post.published_at);
          this.slugManuallyEdited = true;
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(
            error instanceof HttpErrorResponse
              ? (error.error?.error?.message ?? 'No se pudo cargar el artículo.')
              : 'No se pudo cargar el artículo.',
          );
        },
      });
  }

  private toSlug(value: string): string {
    return value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private toDateTimeLocal(value: string | null): string {
    return value ? value.replace(' ', 'T').slice(0, 16) : '';
  }
}
