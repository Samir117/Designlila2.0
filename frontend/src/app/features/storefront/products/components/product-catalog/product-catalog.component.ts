import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnChanges,
  OnInit,
  PLATFORM_ID,
  SimpleChanges,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import {
  cloudinaryImageSrcset,
  cloudinaryImageUrl,
} from '../../../../../shared/utils/cloudinary-image-url';
import type {
  ConsultaCatalogoProductos,
  OrdenProductosPublicos,
  ProductoCatalogoPublico,
} from '../../modelos/producto-publico.models';
import { ProductosPublicosService } from '../../services/productos-publicos.service';
import { precioBaseVigente, tieneOfertaVigente } from '../../../utils/calculo-descuento-cantidad';

interface OpcionOrdenCatalogo {
  label: string;
  value: OrdenProductosPublicos;
}

@Component({
  selector: 'app-product-catalog',
  standalone: true,
  imports: [AppButtonComponent, AppErrorMessageComponent, AppSkeletonComponent, MonedaPipe],
  templateUrl: './product-catalog.component.html',
  styleUrl: './product-catalog.component.scss',
})
export class ProductCatalogComponent implements OnInit, OnChanges {
  readonly productSelected = output<ProductoCatalogoPublico>();
  readonly categorySlug = input<string | null>(null);
  readonly categoryName = input<string | null>(null);

  protected readonly productos = signal<ProductoCatalogoPublico[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(1);
  protected readonly orden = signal<OrdenProductosPublicos>('newest');
  protected readonly cargando = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorApi = signal<string | null>(null);
  protected readonly hayMasProductos = computed(() => this.productos().length < this.total());
  protected readonly skeletonCards = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly imageWidths = [320, 480, 640];
  protected readonly optimizedImageUrl = cloudinaryImageUrl;
  protected readonly imageSrcset = cloudinaryImageSrcset;
  protected readonly opcionesOrden: OpcionOrdenCatalogo[] = [
    { label: 'Más recientes', value: 'newest' },
    { label: 'Nombre: A-Z', value: 'name' },
    { label: 'Precio: menor a mayor', value: 'price_asc' },
    { label: 'Precio: mayor a menor', value: 'price_desc' },
  ];

  protected precioActual(producto: ProductoCatalogoPublico): string {
    return precioBaseVigente(producto.precio, producto.precio_oferta);
  }

  protected tieneOferta(producto: ProductoCatalogoPublico): boolean {
    return tieneOfertaVigente(producto.precio, producto.precio_oferta);
  }

  private readonly productosPorPagina = 8;
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productosService = inject(ProductosPublicosService);
  private readonly mensajeError = inject(MensajeErrorService);
  private catalogSubscription?: Subscription;
  private loadMoreSubscription?: Subscription;

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId) && !this.categorySlug()) {
      this.cargarProductos();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['categorySlug'] && isPlatformBrowser(this.platformId)) {
      this.cargarProductos();
    }
  }

  protected cambiarOrden(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      return;
    }

    const select = event.target;
    const opcion = this.opcionesOrden.find(({ value }) => value === select.value);
    if (!opcion) {
      return;
    }

    this.orden.set(opcion.value);
    this.cargarProductos(opcion.value);
  }

  protected cargarProductos(orden: OrdenProductosPublicos = this.orden()): void {
    this.catalogSubscription?.unsubscribe();
    this.loadMoreSubscription?.unsubscribe();
    this.pagina.set(1);
    this.productos.set([]);
    this.total.set(0);
    this.orden.set(orden);
    this.errorApi.set(null);
    this.cargando.set(true);

    this.catalogSubscription = this.productosService
      .listarCatalogo(this.crearConsulta(1, orden))
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.productos.set(respuesta.items);
          this.total.set(respuesta.pagination.total);
        },
        error: (error: unknown) =>
          this.errorApi.set(
            this.mensajeError.obtener(error, {
              conexion:
                'No se pudieron cargar los productos. Verifica tu conexión e inténtalo nuevamente.',
              servidor: 'No se pudieron cargar los productos. Inténtalo más tarde.',
              generico: 'No se pudieron cargar los productos. Inténtalo nuevamente.',
            }),
          ),
      });
  }

  protected cargarMasProductos(): void {
    if (!this.hayMasProductos() || this.cargandoMas()) {
      return;
    }

    const paginaSiguiente = this.pagina() + 1;
    this.errorApi.set(null);
    this.cargandoMas.set(true);

    this.loadMoreSubscription = this.productosService
      .listarCatalogo(this.crearConsulta(paginaSiguiente, this.orden()))
      .pipe(
        finalize(() => this.cargandoMas.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.productos.update((productos) => [...productos, ...respuesta.items]);
          this.pagina.set(respuesta.pagination.page);
          this.total.set(respuesta.pagination.total);
        },
        error: (error: unknown) =>
          this.errorApi.set(
            this.mensajeError.obtener(error, {
              conexion:
                'No se pudieron cargar más productos. Verifica tu conexión e inténtalo nuevamente.',
              servidor: 'No se pudieron cargar más productos. Inténtalo más tarde.',
              generico: 'No se pudieron cargar más productos. Inténtalo nuevamente.',
            }),
          ),
      });
  }

  private crearConsulta(page: number, sort: OrdenProductosPublicos): ConsultaCatalogoProductos {
    const category = this.categorySlug();

    return {
      page,
      perPage: this.productosPorPagina,
      sort,
      ...(category ? { category } : {}),
    };
  }
}
