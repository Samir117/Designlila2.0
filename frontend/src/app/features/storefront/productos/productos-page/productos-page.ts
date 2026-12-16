import { isPlatformBrowser } from '@angular/common';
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
import { catchError, distinctUntilChanged, finalize, map, of, switchMap } from 'rxjs';
import type { ImagenProductoPublico, ProductoDetallePublico } from '../modelos/productos.models';
import { CatalogoProductosService } from '../servicios/catalogo-productos.service';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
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
  protected readonly imagenSeleccionada = signal<ImagenProductoPublico | null>(null);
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
  protected readonly precioActual = computed(() => {
    const producto = this.producto();
    if (!producto) return null;

    return this.varianteSeleccionada()?.precio || producto.precio_oferta || producto.precio;
  });
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogoProductos = inject(CatalogoProductosService);
  ngOnInit(): void {
    this.varianteControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const id = Number(value);
        this.varianteSeleccionadaId.set(Number.isFinite(id) && id > 0 ? id : null);
        this.ajustarCantidadAlStock();
      });

    if (!isPlatformBrowser(this.platformId)) return;

    this.route.paramMap
      .pipe(
        map((params) => params.get('slug')),
        distinctUntilChanged(),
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
            catchError(() => {
              this.error.set('No se pudo cargar el producto.');
              return of(null);
            }),
            finalize(() => this.cargando.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((producto) => {
        this.producto.set(producto);

        const imagenPrincipal =
          producto?.images.find((imagen) => imagen.es_principal === 1) ??
          producto?.images[0] ??
          null;

        this.imagenSeleccionada.set(imagenPrincipal);
      });
  }

  protected seleccionarImagen(imagen: ImagenProductoPublico): void {
    this.imagenSeleccionada.set(imagen);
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
