import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import type { TramoPrecioCantidad } from '../../../storefront/modelos/precio-cantidad.models';
import type {
  GuardarPreciosCantidadInput,
  ProductoPrecioCantidadAdmin,
} from '../modelos/precios-cantidad.models';
import { PreciosCantidadService } from '../services/precios-cantidad.service';

type TramoForm = FormGroup<{
  hasta: FormControl<string>;
  precio: FormControl<string>;
}>;

const PRECIO_PATTERN = /^(0|[1-9]\d{0,9})(\.\d{1,2})?$/;

function crearTramoForm(hasta = '', precio = ''): TramoForm {
  return new FormGroup({
    hasta: new FormControl(hasta, {
      nonNullable: true,
      validators: [Validators.pattern(/^\d+$/), Validators.min(1), Validators.max(999)],
    }),
    precio: new FormControl(precio, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(PRECIO_PATTERN), Validators.min(0)],
    }),
  });
}

@Component({
  selector: 'app-precios-cantidad',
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
  templateUrl: './precios-cantidad.component.html',
  styleUrl: './precios-cantidad.component.scss',
})
export class PreciosCantidadComponent implements OnInit {
  protected readonly productos = signal<ProductoPrecioCantidadAdmin[]>([]);
  protected readonly productosConReglas = signal<ProductoPrecioCantidadAdmin[]>([]);
  protected readonly productoSeleccionado = signal<ProductoPrecioCantidadAdmin | null>(null);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly productControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  protected readonly opcionesProductos = signal<readonly AppSelectOption[]>([]);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly quitando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errorTabla = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly validacionTramos = signal<string | null>(null);
  protected readonly cargandoTabla = signal(false);
  protected readonly paginaTabla = signal(1);
  protected readonly totalProductosConReglas = signal(0);
  protected readonly totalPaginasTabla = () => Math.ceil(this.totalProductosConReglas() / 10);
  protected readonly columnasTabla = ['Producto', 'SKU', 'Precios por unidad'];
  protected readonly form = new FormGroup({
    tramos: new FormArray<TramoForm>([crearTramoForm()]),
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(PreciosCantidadService);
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

  protected get tramos(): FormArray<TramoForm> {
    return this.form.controls.tramos;
  }

  protected precioActual(producto: ProductoPrecioCantidadAdmin): string {
    const oferta = Number(producto.precio_oferta);
    return producto.precio_oferta && Number.isFinite(oferta) && oferta < Number(producto.precio)
      ? producto.precio_oferta
      : producto.precio;
  }

  protected desde(index: number): number | null {
    if (index === 0) return 1;
    const valorAnterior = this.tramos.at(index - 1).controls.hasta.value.trim();
    if (!/^\d+$/.test(valorAnterior)) return null;
    const hastaAnterior = Number(valorAnterior);
    return Number.isInteger(hastaAnterior) ? hastaAnterior + 1 : null;
  }

  protected puedeAgregarTramo(): boolean {
    if (this.tramos.length >= 100) return false;
    let siguienteDesde = 1;
    for (const tramo of this.tramos.controls.slice(0, -1)) {
      const hasta = tramo.controls.hasta.value.trim();
      if (!/^\d+$/.test(hasta)) return false;
      const limite = Number(hasta);
      if (!Number.isInteger(limite) || limite < siguienteDesde || limite > 999) return false;
      siguienteDesde = limite + 1;
    }
    const ultimoHasta = this.tramos.at(this.tramos.length - 1).controls.hasta.value.trim();
    if (!/^\d+$/.test(ultimoHasta)) return false;
    const hasta = Number(ultimoHasta);
    const desde = siguienteDesde;
    return desde !== null && Number.isInteger(hasta) && hasta >= desde && hasta < 999;
  }

  protected agregarTramo(): void {
    if (!this.puedeAgregarTramo()) return;
    this.tramos.push(crearTramoForm());
    this.validacionTramos.set(null);
  }

  protected quitarTramo(index: number): void {
    if (this.tramos.length <= 1) return;
    this.tramos.removeAt(index);
    this.validacionTramos.set(null);
  }

  protected guardar(): void {
    this.submitted.set(true);
    this.productControl.markAsTouched();
    this.form.markAllAsTouched();
    this.error.set(null);
    this.validacionTramos.set(null);

    const producto = this.productoSeleccionado();
    if (!producto || this.productControl.invalid || this.guardando()) return;
    if (producto.descuento_cantidad) {
      this.error.set(
        'Este producto ya tiene un descuento por porcentaje aplicado. Desactívalo en Descuentos por cantidad antes de configurar precios por unidad.',
      );
      return;
    }

    const tiers = this.crearPayloadTramos();
    if (!tiers) return;

    this.guardando.set(true);
    this.api
      .guardar(producto.id, { tiers })
      .pipe(
        finalize(() => this.guardando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          const reglasGuardadas = tiers.map((tier) => ({
            cantidad_desde: tier.quantity_from,
            cantidad_hasta: tier.quantity_to,
            precio_unitario: tier.unit_price,
          }));
          this.actualizarProductoSeleccionado(producto, reglasGuardadas);
          this.alerts.success('Los precios por cantidad se guardaron correctamente.');
          this.reload$.next();
          this.paginaTabla$.next(1);
        },
        error: (error: unknown) =>
          this.error.set(
            this.mensajeError.obtener(error, {
              generico:
                'No se pudieron guardar los precios por cantidad. Revisa los datos e inténtalo nuevamente.',
            }),
          ),
      });
  }

  protected quitarReglas(): void {
    const producto = this.productoSeleccionado();
    if (!producto?.precio_por_cantidad.length || this.quitando()) return;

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
          this.actualizarProductoSeleccionado(producto, []);
          this.cargarTramos([]);
          this.alerts.success('Se quitaron los precios por cantidad de este producto.');
          this.reload$.next();
          this.paginaTabla$.next(1);
        },
        error: (error: unknown) =>
          this.error.set(
            this.mensajeError.obtener(error, {
              generico: 'No se pudieron quitar los precios por cantidad. Inténtalo nuevamente.',
            }),
          ),
      });
  }

  protected cambiarPaginaTabla(page: number): void {
    if (!this.cargandoTabla() && page !== this.paginaTabla()) {
      this.paginaTabla$.next(page);
    }
  }

  private crearPayloadTramos(): GuardarPreciosCantidadInput['tiers'] | null {
    if (this.tramos.length === 0) {
      this.validacionTramos.set('Agrega al menos un tramo de precio.');
      return null;
    }

    const tiers: GuardarPreciosCantidadInput['tiers'] = [];
    let quantityFrom = 1;
    for (const [index, tramo] of this.tramos.controls.entries()) {
      const unitPrice = tramo.controls.precio.value.trim();
      if (!PRECIO_PATTERN.test(unitPrice)) {
        this.validacionTramos.set('Ingresa un precio unitario válido para cada tramo.');
        return null;
      }

      const rawTo = tramo.controls.hasta.value.trim();
      if (rawTo !== '' && !/^\d+$/.test(rawTo)) {
        this.validacionTramos.set('Los límites Hasta deben ser números enteros entre 1 y 999.');
        return null;
      }
      const quantityTo = rawTo === '' ? null : Number(rawTo);
      if (
        (quantityTo !== null &&
          (!Number.isInteger(quantityTo) || quantityTo < quantityFrom || quantityTo > 999)) ||
        (quantityTo === null && index !== this.tramos.length - 1) ||
        (quantityTo !== null && index === this.tramos.length - 1)
      ) {
        this.validacionTramos.set(
          index === this.tramos.length - 1
            ? 'Deja vacío el límite Hasta del último tramo para cubrir las cantidades siguientes.'
            : 'Define un límite Hasta válido antes de agregar el siguiente tramo.',
        );
        return null;
      }

      tiers.push({
        quantity_from: quantityFrom,
        quantity_to: quantityTo,
        unit_price: unitPrice,
      });
      if (quantityTo !== null) quantityFrom = quantityTo + 1;
    }

    return tiers;
  }

  private cargarTramos(tiers: TramoPrecioCantidad[]): void {
    this.tramos.clear();
    if (tiers.length === 0) {
      this.tramos.push(crearTramoForm());
      return;
    }
    tiers.forEach((tier) =>
      this.tramos.push(
        crearTramoForm(
          tier.cantidad_hasta === null ? '' : String(tier.cantidad_hasta),
          tier.precio_unitario,
        ),
      ),
    );
  }

  private actualizarProductoSeleccionado(
    producto: ProductoPrecioCantidadAdmin,
    tiers: TramoPrecioCantidad[],
  ): void {
    const actualizado = { ...producto, precio_por_cantidad: tiers };
    this.productoSeleccionado.set(actualizado);
    this.productos.update((productos) =>
      productos.map((item) => (item.id === actualizado.id ? actualizado : item)),
    );
    this.cargarTramos(tiers);
  }

  private conectarTabla(): void {
    this.paginaTabla$
      .pipe(
        startWith(1),
        switchMap((page) => {
          this.cargandoTabla.set(true);
          this.errorTabla.set(null);
          return this.api.listarConReglas(page).pipe(
            catchError((error: unknown) => {
              this.productosConReglas.set([]);
              this.totalProductosConReglas.set(0);
              this.errorTabla.set(this.mensajeError.obtener(error));
              return EMPTY;
            }),
            finalize(() => this.cargandoTabla.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.productosConReglas.set(response.items);
        this.paginaTabla.set(response.pagination.page);
        this.totalProductosConReglas.set(response.pagination.total);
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
              this.cargarTramos([]);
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
            label: `${producto.nombre} · ${producto.sku}${producto.precio_por_cantidad.length ? ' · precio por cantidad activo' : ''}${producto.descuento_cantidad ? ' · descuento porcentual activo' : ''}`,
          })),
        );
        const selectedId = this.productControl.value;
        const producto = response.items.find((item) => String(item.id) === selectedId);
        if (selectedId && !producto) {
          this.productControl.setValue('', { emitEvent: false });
          this.productoSeleccionado.set(null);
          this.cargarTramos([]);
        } else if (producto) {
          this.productoSeleccionado.set(producto);
        }
      });
  }

  private seleccionarProducto(id: string): void {
    const producto = this.productos().find((item) => String(item.id) === id) ?? null;
    this.productoSeleccionado.set(producto);
    this.error.set(null);
    this.validacionTramos.set(null);
    this.submitted.set(false);
    this.cargarTramos(producto?.precio_por_cantidad ?? []);
  }
}
