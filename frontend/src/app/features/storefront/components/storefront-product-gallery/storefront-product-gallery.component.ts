import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppSkeletonComponent } from '../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';
import {
  cloudinaryImageSrcset,
  cloudinaryImageUrl,
} from '../../../../shared/utils/cloudinary-image-url';
import type { ProductoPublico } from '../../products/modelos/producto-publico.models';
import { ProductosPublicosService } from '../../products/services/productos-publicos.service';

@Component({
  selector: 'app-storefront-product-gallery',
  standalone: true,
  imports: [RouterLink, AppButtonComponent, AppErrorMessageComponent, AppSkeletonComponent],
  templateUrl: './storefront-product-gallery.component.html',
  styleUrl: './storefront-product-gallery.component.scss',
})
export class StorefrontProductGalleryComponent implements OnInit {
  protected readonly productos = signal<ProductoPublico[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorApi = signal<string | null>(null);
  protected readonly skeletonCards = [1, 2, 3, 4];
  protected readonly imageWidths = [320, 480, 640];
  protected readonly optimizedImageUrl = cloudinaryImageUrl;
  protected readonly imageSrcset = cloudinaryImageSrcset;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productosService = inject(ProductosPublicosService);
  private readonly mensajeError = inject(MensajeErrorService);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.cargarProductos();
    }
  }

  protected cargarProductos(): void {
    this.errorApi.set(null);
    this.cargando.set(true);

    this.productosService
      .listarParaGaleria()
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (productos) => this.productos.set(productos),
        error: (error: unknown) =>
          this.errorApi.set(
            this.mensajeError.obtener(error, {
              conexion:
                'No se pudieron cargar las imágenes de productos. Verifica tu conexión e inténtalo nuevamente.',
              servidor: 'No se pudieron cargar las imágenes de productos. Inténtalo más tarde.',
              generico: 'No se pudieron cargar las imágenes de productos. Inténtalo nuevamente.',
            }),
          ),
      });
  }
}
