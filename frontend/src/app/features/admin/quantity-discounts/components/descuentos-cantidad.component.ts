import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  EMPTY,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  merge,
  startWith,
  switchMap,
} from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import {
  AppSelectComponent,
  type AppSelectOption,
} from '../../../../shared/components/atoms/app-select/app-select.component';
import { AppCardComponent } from '../../../../shared/components/molecules/app-card/app-card.component';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppPaginationComponent } from '../../../../shared/components/molecules/app-pagination/app-pagination.component';
import { AppTableComponent } from '../../../../shared/components/molecules/app-table/app-table.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { MonedaPipe } from '../../../../shared/pipes/moneda.pipe';
import { AppAlertService } from '../../../../shared/services/app-alert.service';
import type { ProductoDescuentoCantidadAdmin } from '../modelos/descuentos-cantidad.models';
import { DescuentosCantidadService } from '../services/descuentos-cantidad.service';

@Component({
  selector: 'app-descuentos-cantidad',
  standalone: true,
  imports: [
    AppButtonComponent,
    AppCardComponent,
    AppErrorMessageComponent,
    AppInputComponent,
    AppPaginationComponent,
    AppPageHeaderComponent,
    AppSelectComponent,
    AppTableComponent,
    MonedaPipe,
    ReactiveFormsModule,
  ],
  templateUrl: './descuentos-cantidad.component.html',
  styleUrl: './descuentos-cantidad.component.scss',
})
export class DescuentosCantidadComponent implements OnInit {
  protected readonly productos = signal<ProductoDescuentoCantidadAdmin[]>([]);
  protected readonly productosConDescuento = signal<ProductoDescuentoCantidadAdmin[]>([]);
  protected readonly productoSeleccionado = signal<ProductoDescuentoCantidadAdmin | null>(null);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly productControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  protected readonly percentageControl = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/),
      Validators.min(0.01),
      Validators.max(99.99),
    ],
  });
  protected readonly minimumQuantityControl = new FormControl('2', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(/^\d+$/),
      Validators.min(2),
      Validators.max(99),
    ],
  });
  protected readonly opcionesProductos = signal<readonly AppSelectOption[]>([]);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly quitando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errorTabla = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly cargandoTabla = signal(false);
  protected readonly paginaTabla = signal(1);
  protected readonly totalProductosConDescuento = signal(0);
  protected readonly totalPaginasTabla = () => Math.ceil(this.totalProductosConDescuento() / 10);
  protected readonly columnasTabla = ['Producto', 'SKU', 'Unidades mínimas', 'Descuento'];

  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(DescuentosCantidadService);
  private readonly alerts = inject(AppAlertService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly reload$ = new Subject<void>();
  private readonly paginaTabla$ = new Subject<number>();

  ngOnInit(): void {
    this.conectarBusqueda();
    this.conectarTabla();
    this.productControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => this.seleccionarProducto(id));
  }

  protected guardar(): void {
    this.submitted.set(true);
    this.productControl.markAsTouched();
    this.percentageControl.markAsTouched();
    this.minimumQuantityControl.markAsTouched();
    const producto = this.productoSeleccionado();

    if (
      !producto ||
      this.productControl.invalid ||
      this.percentageControl.invalid ||
      this.minimumQuantityControl.invalid
    ) {
      return;
    }
    if (producto.precio_por_cantidad?.length) {
      this.error.set(
        'Este producto ya tiene precios por cantidad aplicados. Desactívalos en el módulo Precios por cantidad para configurar un descuento por porcentaje.',
      );
      return;
    }

    this.guardando.set(true);
    this.error.set(null);
    this.api
      .guardar(producto.id, {
        percentage: this.percentageControl.value.trim(),
        minimum_quantity: Number(this.minimumQuantityControl.value),
      })
      .pipe(
        finalize(() => this.guardando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.alerts.success('El descuento por cantidad se guardó correctamente.');
          this.reload$.next();
          this.paginaTabla$.next(1);
        },
        error: (error: unknown) =>
          this.error.set(
            this.mensajeError.obtener(error, {
              generico: 'No se pudo guardar el descuento. Revisa los datos e inténtalo nuevamente.',
            }),
          ),
      });
  }

  protected quitarDescuento(): void {
    const producto = this.productoSeleccionado();
    if (!producto?.descuento_cantidad || this.quitando()) return;

    this.quitando.set(true);
    this.error.set(null);
    this.api
      .quitar(producto.id)
      .pipe(
        finalize(() => this.quitando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.alerts.success('Se quitó el descuento de este producto.');
          this.percentageControl.setValue('');
          this.minimumQuantityControl.setValue('2');
          this.reload$.next();
          this.paginaTabla$.next(1);
        },
        error: (error: unknown) =>
          this.error.set(
            this.mensajeError.obtener(error, {
              generico: 'No se pudo quitar el descuento. Inténtalo nuevamente.',
            }),
          ),
      });
  }

  protected precioActual(producto: ProductoDescuentoCantidadAdmin): string {
    const oferta = Number(producto.precio_oferta);
    return producto.precio_oferta && Number.isFinite(oferta) && oferta < Number(producto.precio)
      ? producto.precio_oferta
      : producto.precio;
  }

  protected cambiarPaginaTabla(page: number): void {
    if (!this.cargandoTabla() && page !== this.paginaTabla()) {
      this.paginaTabla$.next(page);
    }
  }

  private conectarTabla(): void {
    this.paginaTabla$
      .pipe(
        startWith(1),
        switchMap((page) => {
          this.cargandoTabla.set(true);
          this.errorTabla.set(null);
          return this.api.listarConDescuento(page).pipe(
            catchError((error: unknown) => {
              this.productosConDescuento.set([]);
              this.totalProductosConDescuento.set(0);
              this.errorTabla.set(this.mensajeError.obtener(error));
              return EMPTY;
            }),
            finalize(() => this.cargandoTabla.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.productosConDescuento.set(response.items);
        this.paginaTabla.set(response.pagination.page);
        this.totalProductosConDescuento.set(response.pagination.total);
      });
  }

  private conectarBusqueda(): void {
    merge(
      this.searchControl.valueChanges.pipe(
        debounceTime(250),
        map((value) => value.trim()),
        distinctUntilChanged(),
      ),
      this.reload$.pipe(map(() => this.searchControl.value.trim())),
    )
      .pipe(
        startWith(this.searchControl.value.trim()),
        switchMap((search) => {
          this.error.set(null);
          this.cargando.set(true);
          return this.api.listar(search).pipe(
            catchError((error: unknown) => {
              this.productos.set([]);
              this.opcionesProductos.set([]);
              this.productControl.setValue('', { emitEvent: false });
              this.productoSeleccionado.set(null);
              this.error.set(this.mensajeError.obtener(error));
              return EMPTY;
            }),
            finalize(() => this.cargando.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.productos.set(response.items);
        this.opcionesProductos.set(
          response.items.map((producto) => ({
            value: String(producto.id),
            label: `${producto.nombre} · ${producto.sku}${producto.descuento_cantidad ? ` · ${producto.descuento_cantidad.porcentaje}% activo` : ''}${producto.precio_por_cantidad?.length ? ' · precio por cantidad activo' : ''}`,
          })),
        );
        const selectedId = this.productControl.value;
        const producto = response.items.find((item) => String(item.id) === selectedId);
        if (selectedId && !producto) {
          this.productControl.setValue('', { emitEvent: false });
          this.productoSeleccionado.set(null);
          this.percentageControl.setValue('');
          this.minimumQuantityControl.setValue('2');
        } else if (producto) {
          this.productoSeleccionado.set(producto);
        }
      });
  }

  private seleccionarProducto(id: string): void {
    const producto = this.productos().find((item) => String(item.id) === id) ?? null;
    this.productoSeleccionado.set(producto);
    this.error.set(null);
    this.submitted.set(false);
    this.percentageControl.setValue(producto?.descuento_cantidad?.porcentaje ?? '');
    this.minimumQuantityControl.setValue(
      String(producto?.descuento_cantidad?.cantidad_minima ?? 2),
    );
    this.percentageControl.markAsPristine();
    this.minimumQuantityControl.markAsPristine();
  }
}
