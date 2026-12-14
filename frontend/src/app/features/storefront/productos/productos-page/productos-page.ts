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
  ],
})
export class ProductosPage implements OnInit {
  protected readonly producto = signal<ProductoDetallePublico | null>(null);
  protected readonly imagenSeleccionada = signal<ImagenProductoPublico | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly varianteControl = new FormControl('', { nonNullable: true });
  protected readonly varianteSeleccionadaId = signal<number | null>(null);
  protected readonly opcionesVariantes = computed<readonly AppSelectOption[]>(() =>
    (this.producto()?.variants ?? []).map((variante) => {
      const atributos = Object.entries(variante.atributos)
        .map(([nombre, valor]) => `${nombre}: ${String(valor)}`)
        .join(' · ');

      return {
        value: String(variante.id),
        label: `${variante.nombre}${atributos ? ` (${atributos})` : ''}${variante.in_stock ? '' : ' — Agotado'}`,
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
}
