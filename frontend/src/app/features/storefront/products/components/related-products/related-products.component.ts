import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnChanges,
  PLATFORM_ID,
  SimpleChanges,
  ElementRef,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import {
  cloudinaryImageSrcset,
  cloudinaryImageUrl,
} from '../../../../../shared/utils/cloudinary-image-url';
import type { ProductoCatalogoPublico } from '../../modelos/producto-publico.models';
import { ProductosRelacionadosService } from '../../services/productos-relacionados.service';

@Component({
  selector: 'app-related-products',
  standalone: true,
  imports: [
    RouterLink,
    AppButtonComponent,
    AppErrorMessageComponent,
    AppSkeletonComponent,
    MonedaPipe,
  ],
  templateUrl: './related-products.component.html',
  styleUrl: './related-products.component.scss',
})
export class RelatedProductsComponent implements OnChanges {
  readonly categoriaId = input<number | null>(null);
  readonly productoId = input.required<number>();

  protected readonly productos = signal<ProductoCatalogoPublico[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorApi = signal<string | null>(null);
  protected readonly skeletonCards = [1, 2, 3, 4];
  protected readonly imageWidths = [320, 480, 640];
  protected readonly optimizedImageUrl = cloudinaryImageUrl;
  protected readonly imageSrcset = cloudinaryImageSrcset;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productosRelacionados = inject(ProductosRelacionadosService);
  private readonly mensajeError = inject(MensajeErrorService);

  private readonly carrusel = viewChild<ElementRef<HTMLUListElement>>('carrusel');
  private ultimaInteraccion = 0;

  constructor() {
    // Solo se ejecuta en el navegador
    afterNextRender(() => {
      const intervalo = setInterval(() => this.avanzar(), 4000);
      this.destroyRef.onDestroy(() => clearInterval(intervalo));
    });
  }

  protected pausar(): void {
    this.ultimaInteraccion = Date.now();
  }

  private avanzar(): void {
    const lista = this.carrusel()?.nativeElement;
    if (
      !lista ||
      document.hidden ||
      Date.now() - this.ultimaInteraccion < 6000 ||
      !matchMedia('(max-width: 900px)').matches ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const enElFinal = lista.scrollLeft + lista.clientWidth >= lista.scrollWidth - 5;
    const separacion = parseFloat(getComputedStyle(lista).columnGap) || 0;
    lista.scrollTo({
      left: enElFinal ? 0 : lista.scrollLeft + lista.clientWidth + separacion,
      behavior: 'smooth',
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['categoriaId'] || changes['productoId']) && isPlatformBrowser(this.platformId)) {
      this.cargarProductos();
    }
  }

  protected cargarProductos(): void {
    this.errorApi.set(null);
    this.cargando.set(true);

    this.productosRelacionados
      .listar(this.categoriaId(), this.productoId())
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (productos) => this.productos.set(productos),
        error: (error: unknown) =>
          this.errorApi.set(
            this.mensajeError.obtener(error, {
              conexion: 'No se pudieron cargar los productos relacionados. Verifica tu conexión.',
              servidor: 'No se pudieron cargar los productos relacionados. Inténtalo más tarde.',
              generico: 'No se pudieron cargar los productos relacionados. Inténtalo nuevamente.',
            }),
          ),
      });
  }
}
