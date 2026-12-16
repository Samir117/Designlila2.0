import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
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
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { NuevoProductoModal } from '../nuevo-producto-modal/nuevo-producto-modal';
import { AppAlertService } from '../../../../../shared/services/app-alert.service';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { ProductosService } from '../../services/productos.service';
import { MetricasService } from '../../services/metricas.service';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import type { MetricasDashboard } from '../../modelos/metricas.models';
import type { ProductoAdminListado } from '../../modelos/producto.models';
import { AppBadgeComponent } from '../../../../../shared/components/atoms/app-badge/app-badge.component';
import { ProductEditModal } from '../product-edit-modal/product-edit-modal';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
@Component({
  selector: 'app-products-management',
  standalone: true,
  templateUrl: './products-management.component.html',
  styleUrl: './products-management.component.scss',
  imports: [
    AppPageHeaderComponent,
    AppCardComponent,
    AppTableComponent,
    AppButtonComponent,
    NuevoProductoModal,
    AppInputComponent,
    AppBadgeComponent,
    ProductEditModal,
    MonedaPipe,
    AppErrorMessageComponent,
    AppSkeletonComponent,
    ReactiveFormsModule,
  ],
})
export class ProductsManagementComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly alerts = inject(AppAlertService);
  protected readonly productos = signal<ProductoAdminListado[]>([]);
  protected readonly metricas = signal<MetricasDashboard | null>(null);
  protected readonly productoEnEdicion = signal<ProductoAdminListado | null>(null);
  protected readonly editando = signal(false);
  protected readonly errorProductos = signal<string | null>(null);
  protected readonly cargarPorductos = signal(false);
  protected readonly cargandoMetricas = signal(false);
  protected readonly errorMetricas = signal<string | null>(null);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly productosApi = inject(ProductosService);
  private readonly metricasApi = inject(MetricasService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly reloadProducts$ = new Subject<void>();

  protected readonly columnasProductos = [
    'Nombre',
    'Categoria',
    'Precio',
    'Tipo',
    'Tipo Producto',
    'Estado',
    'Acciones',
  ];

  ngOnInit(): void {
    this.conectarBusquedaProductos();
    this.cargarMetricas();
  }
  protected abrirModal(): void {
    this.editando.set(true);
  }

  protected cerrarModal(): void {
    this.editando.set(false);
  }

  protected productoCreado(): void {
    this.cerrarModal();
    this.listarProductos();
    this.cargarMetricas();
    this.alerts.success('El producto se creó correctamente.');
  }

  protected abrirEdicion(producto: ProductoAdminListado): void {
    this.productoEnEdicion.set(producto);
  }

  protected cerrarEdicion(): void {
    this.productoEnEdicion.set(null);
  }

  protected productoActualizado(): void {
    this.cerrarEdicion();
    this.listarProductos();
    this.alerts.success('El producto se actualizó correctamente.');
  }

  protected listarProductos(): void {
    this.reloadProducts$.next();
  }

  private conectarBusquedaProductos(): void {
    merge(
      this.searchControl.valueChanges.pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
      ),
      this.reloadProducts$.pipe(map(() => this.searchControl.value.trim())),
    )
      .pipe(
        startWith(this.searchControl.value.trim()),
        switchMap((search) => {
          this.errorProductos.set(null);
          this.cargarPorductos.set(true);

          return this.productosApi.getProductos(search).pipe(
            catchError((error: unknown) => {
              this.productos.set([]);
              this.errorProductos.set(this.mensajeError.obtener(error));
              return EMPTY;
            }),
            finalize(() => this.cargarPorductos.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => this.productos.set(response.items));
  }

  private cargarMetricas(): void {
    this.errorMetricas.set(null);
    this.cargandoMetricas.set(true);
    this.metricasApi
      .getResumen()
      .pipe(finalize(() => this.cargandoMetricas.set(false)))
      .subscribe({
        next: (metricas) => this.metricas.set(metricas),
        error: (error: unknown) => this.errorMetricas.set(this.mensajeError.obtener(error)),
      });
  }
}
