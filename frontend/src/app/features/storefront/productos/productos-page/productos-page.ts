import { isPlatformServer } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import {
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  of,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import type { ImagenProductoPublico, ProductoDetallePublico } from '../modelos/productos.models';
import {
  calcularAhorroTotal,
  calcularPrecioConDescuento,
  precioBaseVigente,
  tieneOfertaVigente as calcularTieneOfertaVigente,
} from '../../utils/calculo-descuento-cantidad';
import { CatalogoProductosService } from '../servicios/catalogo-productos.service';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import {
  absoluteSeoUrl,
  canonicalSiteUrl,
  CANONICAL_SITE_ORIGIN,
  ORGANIZATION_SCHEMA_ID,
} from '../../../../core/seo/site-seo';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppBadgeComponent } from '../../../../shared/components/atoms/app-badge/app-badge.component';
import {
  AppSelectComponent,
  type AppSelectOption,
} from '../../../../shared/components/atoms/app-select/app-select.component';
import { MonedaPipe } from '../../../../shared/pipes/moneda.pipe';
import { CarritoService } from '../../carrito/services/carrito.service';
import { AppAlertService } from '../../../../shared/services/app-alert.service';
import { RelatedProductsComponent } from '../../products/components/related-products/related-products.component';
import { MigajasDePanComponent } from '../../../../shared/components/molecules/migajas-de-pan/migajas-de-pan.component';
import type { MigajaDePan } from '../../../../shared/modelos/migajas-de-pan.models';

@Component({
  selector: 'app-productos-page',
  templateUrl: './productos-page.html',
  styleUrl: './productos-page.scss',
  imports: [
    AppPageHeaderComponent,
    MonedaPipe,
    AppBadgeComponent,
    AppSelectComponent,
    ReactiveFormsModule,
    RelatedProductsComponent,
    MigajasDePanComponent,
  ],
})
export class ProductosPage implements OnInit {
  protected readonly producto = signal<ProductoDetallePublico | null>(null);
  protected readonly mostrarAvisoImagen = computed(
    () => normalizarCategoria(this.producto()?.categoria ?? null) !== 'insumos y materiales',
  );
  protected readonly stockRestante = computed(() => {
    const producto = this.producto();
    if (!producto || (producto.modo_inventario === 'variantes' && !this.varianteSeleccionada())) {
      return null;
    }

    const stock = this.stockDisponible();
    if (stock === null) return null;

    return Math.max(0, stock - this.cantidad());
  });
  protected readonly migajas = computed<readonly MigajaDePan[]>(() => {
    const producto = this.producto();
    return [
      { texto: 'Inicio', url: '/' },
      { texto: 'Tienda', url: '/tienda' },
      ...(producto
        ? [{ texto: producto.nombre, url: `/productos/${encodeURIComponent(producto.slug)}` }]
        : [{ texto: 'Producto' }]),
    ];
  });
  protected readonly origenCanonico = CANONICAL_SITE_ORIGIN;
  protected readonly imagenSeleccionada = signal<ImagenProductoPublico | null>(null);
  protected readonly indiceImagenActual = computed(() => {
    const selectedImageId = this.imagenSeleccionada()?.id;
    const index = (this.producto()?.images ?? []).findIndex(
      (image) => image.id === selectedImageId,
    );
    return index >= 0 ? index : 0;
  });
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly varianteControl = new FormControl('', { nonNullable: true });
  protected readonly varianteSeleccionadaId = signal<number | null>(null);
  protected readonly cantidad = signal(1);
  protected readonly carrito = inject(CarritoService);
  private readonly alerts = inject(AppAlertService);
  protected readonly opcionesVariantes = computed<readonly AppSelectOption[]>(() =>
    (this.producto()?.variants ?? []).map((variante) => {
      const valoresAtributos = Object.values(variante.atributos)
        .filter((valor) => valor !== null && valor !== undefined)
        .map((valor) => String(valor).trim())
        .filter(Boolean)
        .join(' · ');

      return {
        value: String(variante.id),
        label: `${valoresAtributos || variante.nombre}${variante.in_stock ? '' : ' — Agotado'}`,
        disabled: !variante.in_stock,
      };
    }),
  );
  protected readonly varianteSeleccionada = computed(() => {
    const producto = this.producto();
    const varianteId = this.varianteSeleccionadaId();
    return producto?.variants.find((variante) => variante.id === varianteId) ?? null;
  });
  protected readonly precioBaseActual = computed(() => {
    const producto = this.producto();
    if (!producto) return null;

    return (
      this.varianteSeleccionada()?.precio ||
      precioBaseVigente(producto.precio, producto.precio_oferta)
    );
  });
  protected readonly tieneOfertaVigente = computed(() => {
    const producto = this.producto();
    return producto ? calcularTieneOfertaVigente(producto.precio, producto.precio_oferta) : false;
  });
  protected readonly descuentoCantidadAplicado = computed(() => {
    const producto = this.producto();
    if (!producto || (producto.modo_inventario === 'variantes' && !this.varianteSeleccionada())) {
      return null;
    }

    const descuento = producto.descuento_cantidad ?? null;
    return descuento && this.cantidad() >= descuento.cantidad_minima ? descuento : null;
  });
  protected readonly precioActual = computed(() => {
    const precio = this.precioBaseActual();
    const descuento = this.descuentoCantidadAplicado();
    return precio && descuento ? calcularPrecioConDescuento(precio, descuento.porcentaje) : precio;
  });
  protected readonly ahorroPorUnidad = computed(() => {
    const precio = this.precioBaseActual();
    const descuento = this.descuentoCantidadAplicado();
    return precio && descuento ? calcularAhorroTotal(precio, descuento.porcentaje, 1) : '0.00';
  });
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogoProductos = inject(CatalogoProductosService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);
  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.seoDocument.clearPageMetadata());

    this.varianteControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const id = Number(value);
        this.varianteSeleccionadaId.set(Number.isFinite(id) && id > 0 ? id : null);
        this.ajustarCantidadAlStock();
      });

    this.route.paramMap
      .pipe(
        map((params) => params.get('slug')),
        distinctUntilChanged(),
        tap(() => {
          this.seoDocument.clearPageMetadata();
          this.actualizarMetadatosBase();
        }),
        switchMap((slug) => {
          this.producto.set(null);
          this.imagenSeleccionada.set(null);
          this.varianteControl.setValue('');
          this.varianteSeleccionadaId.set(null);
          this.cantidad.set(1);
          this.error.set(null);

          if (!slug) {
            this.cargando.set(false);
            return of(null);
          }

          this.cargando.set(true);

          return this.catalogoProductos.obtenerPorSlug(slug).pipe(
            catchError((error: unknown) => {
              this.error.set('No se pudo cargar el producto.');
              if (isPlatformServer(this.platformId)) return throwError(() => error);
              return of(null);
            }),
            finalize(() => this.cargando.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((producto) => {
        this.producto.set(producto);
        if (producto) this.actualizarMetadatosProducto(producto);

        const imagenPrincipal =
          producto?.images.find((imagen) => imagen.es_principal === 1) ??
          producto?.images[0] ??
          null;

        this.imagenSeleccionada.set(imagenPrincipal);
      });
  }

  private actualizarMetadatosBase(): void {
    const title = 'Producto | Tienda Design Lila';
    const description = 'Descubre productos personalizados en la tienda virtual de Design Lila.';

    this.title.setTitle(title);
    this.seoDocument.clearPageRobots();
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'product' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.removeTag('property="og:url"');
    this.meta.removeTag('property="og:image"');
    this.meta.removeTag('name="twitter:image"');
  }

  private actualizarMetadatosProducto(producto: ProductoDetallePublico): void {
    const title = producto.meta_title?.trim() || `${producto.nombre} | Design Lila`;
    const description =
      producto.meta_description?.trim() ||
      producto.descripcion_corta?.trim() ||
      producto.descripcion?.replace(/\s+/g, ' ').trim().slice(0, 160) ||
      'Descubre productos personalizados en la tienda virtual de Design Lila.';
    const url = canonicalSiteUrl(`/productos/${encodeURIComponent(producto.slug)}`);
    const images = producto.images
      .map((image) => absoluteSeoUrl(image.ruta))
      .filter((image): image is string => image !== null);
    const variants = producto.modo_inventario === 'variantes' ? producto.variants : [];
    const offers =
      variants.length > 0
        ? variants.map((variant) =>
            this.crearOferta(variant.precio, variant.in_stock, variant.sku, variant.nombre, url),
          )
        : [
            this.crearOferta(
              producto.precio_oferta?.trim() || producto.precio,
              producto.in_stock,
              producto.sku,
              producto.nombre,
              url,
            ),
          ];

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'product' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({
      name: 'twitter:card',
      content: images.length > 0 ? 'summary_large_image' : 'summary',
    });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    if (images.length > 0) {
      this.meta.updateTag({ property: 'og:image', content: images[0] });
      this.meta.updateTag({ name: 'twitter:image', content: images[0] });
    }

    this.seoDocument.setCanonicalUrl(url);
    this.seoDocument.setStructuredData({
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${url}#product`,
      name: producto.nombre,
      ...(description ? { description } : {}),
      ...(images.length > 0 ? { image: images } : {}),
      ...(producto.sku.trim() ? { sku: producto.sku.trim() } : {}),
      brand: { '@type': 'Brand', name: 'Design Lila' },
      ...(producto.categoria?.trim() ? { category: producto.categoria.trim() } : {}),
      url,
      offers: offers.length === 1 ? offers[0] : offers,
    });
  }

  private crearOferta(
    price: string,
    inStock: number,
    sku: string,
    name: string,
    url: string,
  ): Record<string, unknown> {
    const normalizedPrice = price.trim();
    if (
      !normalizedPrice ||
      !Number.isFinite(Number(normalizedPrice)) ||
      Number(normalizedPrice) < 0
    ) {
      throw new Error(`El producto "${name}" no tiene un precio válido para su schema SEO.`);
    }

    return {
      '@type': 'Offer',
      url,
      priceCurrency: 'COP',
      price: normalizedPrice,
      availability: `https://schema.org/${Number(inStock) === 1 ? 'InStock' : 'OutOfStock'}`,
      itemCondition: 'https://schema.org/NewCondition',
      ...(sku.trim() ? { sku: sku.trim() } : {}),
      ...(name.trim() ? { name: name.trim() } : {}),
      seller: { '@id': ORGANIZATION_SCHEMA_ID },
    };
  }

  protected cambiarImagen(delta: number): void {
    const images = this.producto()?.images ?? [];
    if (images.length < 2) return;

    const nextIndex = (this.indiceImagenActual() + delta + images.length) % images.length;
    this.imagenSeleccionada.set(images[nextIndex]);
  }

  protected cambiarCantidad(delta: number): void {
    this.cantidad.update((actual) => {
      const siguiente = Math.max(1, actual + delta);
      const stock = this.stockDisponible();
      return stock === null ? siguiente : Math.min(stock, siguiente);
    });
  }

  protected agregarAlCarrito(): void {
    const producto = this.producto();
    if (!producto || !this.puedeAgregar()) return;

    const agregado = this.carrito.agregar(producto, this.cantidad(), this.varianteSeleccionada());
    if (agregado) {
      this.alerts.success('Producto añadido al carrito.');
    } else {
      this.alerts.info('Ya agregaste todo el stock disponible de este producto.');
    }
  }

  protected readonly stockDisponible = computed<number | null>(() => {
    const producto = this.producto();
    if (!producto) return 1;
    if (producto.modo_inventario === 'variantes') {
      const variante = this.varianteSeleccionada();
      return variante ? variante.stock : 0;
    }
    return producto.stock;
  });
  protected readonly puedeAgregar = computed(() => {
    const producto = this.producto();
    const stock = this.stockDisponible();
    return (
      !!producto &&
      (stock === null || stock > 0) &&
      (producto.modo_inventario !== 'variantes' || !!this.varianteSeleccionada())
    );
  });

  private ajustarCantidadAlStock(): void {
    const stock = this.stockDisponible();
    if (stock !== null && stock > 0) {
      this.cantidad.update((actual) => Math.min(actual, stock));
    } else if (stock === 0) {
      this.cantidad.set(1);
    }
  }
}

function normalizarCategoria(categoria: string | null): string {
  return (categoria ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}
