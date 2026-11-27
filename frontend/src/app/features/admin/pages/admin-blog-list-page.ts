import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BlogApiService, BlogPost, BlogStatus } from '../../blog/data-access/blog-api.service';

@Component({
  selector: 'app-admin-blog-list-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section aria-labelledby="blog-title">
      <div class="page-heading">
        <div>
          <p class="eyebrow">Contenido</p>
          <h1 id="blog-title">Blog</h1>
          <p>Redacta ideas, novedades e historias de Design Lila.</p>
        </div>
        <a class="primary" routerLink="/admin/blog/new">Escribir artículo</a>
      </div>

      @if (message()) {
        <p class="success" role="status">{{ message() }}</p>
      }
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }

      <form class="filters" (ngSubmit)="searchPosts()">
        <label for="blog-search">Buscar artículos</label>
        <input
          id="blog-search"
          name="search"
          [(ngModel)]="search"
          placeholder="Título o categoría"
        />
        <label for="blog-status">Estado</label>
        <select id="blog-status" name="status" [(ngModel)]="status">
          <option value="">Todos</option>
          <option value="borrador">Borradores</option>
          <option value="publicado">Publicados</option>
          <option value="programado">Programados</option>
        </select>
        <button type="submit" [disabled]="loading()">Filtrar</button>
      </form>

      @if (loading()) {
        <p role="status">Cargando artículos…</p>
      } @else if (posts().length) {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Artículo</th>
                <th>Categoría</th>
                <th>Autor</th>
                <th>Estado</th>
                <th>Actualizado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (post of posts(); track post.id) {
                <tr>
                  <td>
                    <strong>{{ post.title }}</strong>
                    <small>/blog/{{ post.slug }}</small>
                  </td>
                  <td>{{ post.category || 'Sin categoría' }}</td>
                  <td>{{ post.author }}</td>
                  <td>
                    <span class="status" [class]="statusClass(post.status)">{{
                      statusLabel(post.status)
                    }}</span>
                  </td>
                  <td>{{ post.updated_at }}</td>
                  <td class="actions">
                    <a class="quiet" [routerLink]="['/admin/blog', post.id, 'edit']">Editar</a>
                    @if (post.status === 'publicado') {
                      <a
                        class="quiet"
                        [routerLink]="['/blog', post.slug]"
                        target="_blank"
                        rel="noopener"
                        >Ver</a
                      >
                    }
                    <button
                      type="button"
                      class="danger"
                      [disabled]="deletingId() === post.id"
                      (click)="remove(post)"
                    >
                      {{ deletingId() === post.id ? 'Eliminando…' : 'Eliminar' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="pagination">
          <button
            type="button"
            class="quiet"
            [disabled]="page() <= 1 || loading()"
            (click)="changePage(page() - 1)"
          >
            Anterior
          </button>
          <span>Página {{ page() }} · {{ total() }} artículos</span>
          <button
            type="button"
            class="quiet"
            [disabled]="page() * 25 >= total() || loading()"
            (click)="changePage(page() + 1)"
          >
            Siguiente
          </button>
        </div>
      } @else {
        <div class="empty-state">
          <p class="eyebrow">Tu espacio editorial</p>
          <h2>Aún no hay artículos</h2>
          <p>Empieza con una guía, una noticia o una historia de tus productos.</p>
          <a class="primary" routerLink="/admin/blog/new">Crear el primer artículo</a>
        </div>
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
    h2 {
      margin: 0;
      color: var(--color-heading);
      font: 500 1.8rem var(--font-display);
    }
    .eyebrow {
      margin: 0;
      color: var(--color-accent);
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .page-heading,
    .filters,
    .pagination {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .page-heading {
      justify-content: space-between;
      margin-bottom: 22px;
    }
    .page-heading p:not(.eyebrow) {
      margin: 0.45em 0 0;
    }
    button,
    .primary,
    .quiet {
      min-height: 40px;
      padding: 8px 14px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-pill);
      background: var(--color-background);
      color: var(--color-heading);
      font: inherit;
      font-weight: 650;
      text-decoration: none;
      cursor: pointer;
    }
    button:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }
    .primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-color: var(--color-accent);
      background: var(--color-accent);
      color: var(--color-background);
    }
    .filters {
      flex-wrap: wrap;
      margin: 18px 0;
    }
    .filters label {
      font-weight: 650;
    }
    input,
    select {
      min-height: 42px;
      padding: 9px 11px;
      border: 1px solid var(--color-border);
      border-radius: 9px;
      background: var(--color-background);
      color: var(--color-body);
      font: inherit;
    }
    input {
      width: min(340px, 100%);
    }
    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--color-border);
      border-radius: 14px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    th,
    td {
      padding: 13px 15px;
      border-bottom: 1px solid var(--color-border);
      vertical-align: middle;
    }
    th {
      background: var(--color-secondary);
      color: var(--color-heading);
    }
    tbody tr:last-child td {
      border-bottom: 0;
    }
    td small {
      display: block;
      margin-top: 4px;
      color: var(--color-body-muted);
    }
    .actions {
      white-space: nowrap;
    }
    .actions > * + * {
      margin-left: 5px;
    }
    .actions .danger {
      color: var(--color-danger);
    }
    .status {
      display: inline-block;
      padding: 4px 10px;
      border-radius: var(--radius-pill);
      font-size: 0.88rem;
      font-weight: 700;
    }
    .draft {
      background: var(--color-secondary);
    }
    .published {
      background: #e9f5ee;
      color: var(--color-success);
    }
    .scheduled {
      background: var(--color-accent-soft);
      color: var(--color-accent);
    }
    .pagination {
      justify-content: center;
      margin-top: 16px;
    }
    .empty-state {
      margin: 32px 0;
      padding: 42px 24px;
      border: 1px dashed var(--color-border);
      border-radius: var(--radius-card);
      text-align: center;
    }
    .empty-state p:not(.eyebrow) {
      color: var(--color-body-muted);
    }
    .empty-state .primary {
      margin-top: 8px;
    }
    .error {
      color: var(--color-danger);
    }
    .success {
      color: var(--color-success);
    }
    .quiet {
      background: transparent;
    }
    @media (max-width: 700px) {
      .page-heading {
        align-items: flex-start;
        flex-direction: column;
      }
      .filters {
        align-items: stretch;
      }
      .filters input {
        width: 100%;
      }
      .filters label {
        flex-basis: 100%;
      }
      .actions > * {
        display: inline-block;
        margin: 3px 2px !important;
      }
      .pagination {
        flex-wrap: wrap;
      }
    }
  `,
})
export class AdminBlogListPage {
  private readonly blog = inject(BlogApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly posts = signal<BlogPost[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly deletingId = signal<number | null>(null);
  search = '';
  status = '';

  constructor() {
    this.loadPosts();
  }

  loadPosts(): void {
    this.loading.set(true);
    this.error.set('');
    this.blog
      .getAdminPosts(this.page(), this.search, this.status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.posts.set(result.items);
          this.total.set(result.pagination.total);
          this.loading.set(false);
        },
        error: (error: unknown) => this.fail(error, 'No se pudieron cargar los artículos.'),
      });
  }

  searchPosts(): void {
    this.page.set(1);
    this.loadPosts();
  }

  changePage(page: number): void {
    this.page.set(page);
    this.loadPosts();
  }

  statusLabel(status?: BlogStatus): string {
    return status === 'publicado'
      ? 'Publicado'
      : status === 'programado'
        ? 'Programado'
        : 'Borrador';
  }

  statusClass(status?: BlogStatus): string {
    return status === 'publicado'
      ? 'status published'
      : status === 'programado'
        ? 'status scheduled'
        : 'status draft';
  }

  remove(post: BlogPost): void {
    if (!confirm(`¿Eliminar "${post.title}"? Esta acción no se puede deshacer.`)) return;
    this.deletingId.set(post.id);
    this.error.set('');
    this.blog
      .deletePost(post.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deletingId.set(null);
          this.message.set('Artículo eliminado.');
          this.loadPosts();
        },
        error: (error: unknown) => {
          this.deletingId.set(null);
          this.fail(error, 'No se pudo eliminar el artículo.');
        },
      });
  }

  private fail(error: unknown, fallback: string): void {
    this.loading.set(false);
    this.error.set(
      error instanceof HttpErrorResponse
        ? (error.error?.error?.message ?? fallback)
        : error instanceof Error
          ? error.message
          : fallback,
    );
  }
}
