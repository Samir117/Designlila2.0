import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { ProductCatalogComponent } from '../../../products/components/product-catalog/product-catalog.component';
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
  ],
  templateUrl: './category-page.page.html',
  styleUrl: './category-page.page.scss',
})
export class CategoryPage implements OnInit {
  protected readonly categoria = signal<CategoriaPublica | null>(null);
  protected readonly cargando = signal(true);
  protected readonly errorApi = signal<string | null>(null);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoriasService = inject(CategoriasPublicasService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly reintentar$ = new Subject<void>();

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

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
          this.errorApi.set(null);

          if (!slug) {
            this.cargando.set(false);
            return of(null);
          }

          this.cargando.set(true);

          return this.categoriasService.listarActivas().pipe(
            map((categorias) => categorias.find((categoria) => categoria.slug === slug) ?? null),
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
      .subscribe((categoria) => this.categoria.set(categoria));
  }

  protected reintentar(): void {
    this.reintentar$.next();
  }

  protected abrirProducto(producto: ProductoCatalogoPublico): void {
    void this.router.navigate(['/productos', producto.slug]);
  }
}
