import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  merge,
  of,
  Subject,
  switchMap,
} from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { SeoDocumentService } from '../../../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../../../core/seo/site-seo';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { ProductCatalogComponent } from '../../../products/components/product-catalog/product-catalog.component';
import { CategoryGridComponent } from '../../components/category-grid/category-grid.component';
import type { ProductoCatalogoPublico } from '../../../products/modelos/producto-publico.models';
import type { CategoriaPublica } from '../../modelos/categoria-publica.models';
import { CategoriasPublicasService } from '../../services/categorias-publicas.service';

@Component({
  selector: 'app-category-page',
  standalone: true,
  imports: [
    RouterLink,
    AppButtonComponent,
    AppSkeletonComponent,
    AppErrorMessageComponent,
    AppPageHeaderComponent,
    ProductCatalogComponent,
    CategoryGridComponent,
  ],
  templateUrl: './category-page.page.html',
  styleUrl: './category-page.page.scss',
})
export class CategoryPage implements OnInit {
  protected readonly categoria = signal<CategoriaPublica | null>(null);
  protected readonly categoriasActivas = signal<CategoriaPublica[]>([]);
  protected readonly subcategorias = computed(() => {
    const categoria = this.categoria();
    return categoria
      ? this.categoriasActivas().filter((item) => item.categoria_padre_id === categoria.id)
      : [];
  });
  protected readonly categoriaPadre = computed(() => {
    const categoria = this.categoria();
    return categoria?.categoria_padre_id
      ? (this.categoriasActivas().find((item) => item.id === categoria.categoria_padre_id) ?? null)
      : null;
  });
  protected readonly cargando = signal(true);
  protected readonly errorApi = signal<string | null>(null);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoriasService = inject(CategoriasPublicasService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);
  private readonly reintentar$ = new Subject<void>();

  ngOnInit(): void {
    const slugDeRuta$ = this.route.paramMap.pipe(
      map((params) => params.get('slug')),
      distinctUntilChanged(),
    );
    const slugAlReintentar$ = this.reintentar$.pipe(
      map(() => this.route.snapshot.paramMap.get('slug')),
    );

    merge(slugDeRuta$, slugAlReintentar$)
      .pipe(
        switchMap((slug) => {
          this.categoria.set(null);
          this.categoriasActivas.set([]);
          this.errorApi.set(null);

          if (!slug) {
            this.cargando.set(false);
            return of(null);
          }

          this.cargando.set(true);

          return this.categoriasService.listarActivas().pipe(
            map((categorias) => {
              this.categoriasActivas.set(categorias);
              return categorias.find((categoria) => categoria.slug === slug) ?? null;
            }),
            catchError((error: unknown) => {
              this.errorApi.set(
                this.mensajeError.obtener(error, {
                  conexion:
                    'No se pudo cargar esta categoría. Verifica tu conexión e inténtalo nuevamente.',
                  servidor: 'No se pudo cargar esta categoría. Inténtalo más tarde.',
                  generico: 'No se pudo cargar esta categoría. Inténtalo nuevamente.',
                }),
              );
              return of(null);
            }),
            finalize(() => this.cargando.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((categoria) => {
        this.categoria.set(categoria);
        if (categoria) {
          this.actualizarMetadatos(categoria);
        } else {
          this.seoDocument.setPageNoIndex();
        }
      });
  }

  private actualizarMetadatos(categoria: CategoriaPublica): void {
    const title = categoria.meta_title?.trim() || `${categoria.nombre} | Design Lila`;
    const description =
      categoria.meta_description?.trim() ||
      categoria.descripcion?.replace(/\s+/g, ' ').trim().slice(0, 160) ||
      `Explora productos de ${categoria.nombre} en Design Lila. Enviamos a toda Colombia.`;
    const url = canonicalSiteUrl(`/categorias/${encodeURIComponent(categoria.slug)}`);

    this.title.setTitle(title);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
  }

  protected reintentar(): void {
    this.reintentar$.next();
  }

  protected abrirProducto(producto: ProductoCatalogoPublico): void {
    void this.router.navigate(['/productos', producto.slug]);
  }
}
