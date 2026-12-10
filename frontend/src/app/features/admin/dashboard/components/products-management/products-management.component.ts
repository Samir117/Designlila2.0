import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { finalize } from 'rxjs';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { NuevoProductoModal } from '../nuevo-producto-modal/nuevo-producto-modal';
import { AppAlertService } from '../../../../../shared/services/app-alert.service';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { ProductosService } from '../../services/productos.service';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import type { MetricasProductos, ProductoAdminListado } from '../../modelos/producto.models';
import { AppBadgeComponent } from '../../../../../shared/components/atoms/app-badge/app-badge.component';
import { ProductEditModal } from '../product-edit-modal/product-edit-modal';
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
    CurrencyPipe,
  ],
})
export class ProductsManagementComponent {
  private readonly alerts = inject(AppAlertService);
  protected readonly productos = signal<ProductoAdminListado[]>([]);
  protected readonly metricas = signal<MetricasProductos | null>(null);
  protected readonly productoEnEdicion = signal<ProductoAdminListado | null>(null);
  protected readonly editando = signal(false);
  protected readonly errorProductos = signal<string | null>(null);
  protected readonly cargarPorductos = signal(false);
  protected readonly cargandoMetricas = signal(false);
  protected readonly errorMetricas = signal<string | null>(null);
  protected readonly productosApi = inject(ProductosService);
  private readonly mensajeError = inject(MensajeErrorService);

  protected readonly columnasProductos = [
    'Nombre',
    'Categoria',
    'Precio',
    'Stock',
    'Tipo',
    'Tipo Producto',
    'Estado',
    'Acciones',
  ];

  ngOnInit(): void {
    this.listarProductos();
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
    this.errorProductos.set(null);
    this.cargarPorductos.set(true);

    this.productosApi.getProductos().subscribe({
      next: (productos) => {
        this.productos.set(productos.items);
        this.cargarPorductos.set(false);
      },
      error: (error: unknown) => {
        this.cargarPorductos.set(false);
        this.errorProductos.set(this.mensajeError.obtener(error));
      },
    });
  }

  protected cargarMetricas(): void {
    this.errorMetricas.set(null);
    this.cargandoMetricas.set(true);
    this.productosApi
      .getMetricas()
      .pipe(finalize(() => this.cargandoMetricas.set(false)))
      .subscribe({
        next: (metricas) => this.metricas.set(metricas),
        error: (error: unknown) => this.errorMetricas.set(this.mensajeError.obtener(error)),
      });
  }
}
