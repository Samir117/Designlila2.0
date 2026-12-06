import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppLoading,
  AppModal,
  AppPageHeader,
  AppTable,
  type BadgeVariant,
  type TableColumn,
} from '../../../../shared/components';
import { AppMenuItem } from '../../ui/menu-item/menu-item';
import type { CatalogProduct } from '../../../catalog/data-access/catalog.models';
import { AdminCatalogService } from '../../data-access/admin-catalog.service';
import { AdminMetricsService } from '../../data-access/admin-metrics.service';
import { AdminMetrics } from '../../modelos/metrics.model';
import { MODAL_TYPES, type ModalType } from '../../modelos/modal.model';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [
    CurrencyPipe,
    AppPageHeader,
    AppCard,
    AppMenuItem,
    AppButton,
    AppTable,
    AppModal,
    AppBadge,
    AppLoading,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly metricsService = inject(AdminMetricsService);
  private readonly catalogService = inject(AdminCatalogService);

  readonly selectedSection = signal<string | null>(null);
  readonly metrics = signal<AdminMetrics | null>(null);
  readonly metricsLoading = signal(false);
  readonly metricsError = signal<string | null>(null);
  readonly products = signal<CatalogProduct[] | null>(null);
  readonly productsLoading = signal(false);
  readonly productsError = signal<string | null>(null);
  readonly modalTypes = MODAL_TYPES;
  readonly modalAbierto = signal(false);
  readonly modalActual = signal<ModalType | null>(null);
  readonly modalTitle = computed(() => {
    switch (this.modalActual()) {
      case MODAL_TYPES.PRODUCT:
        return 'Agregar producto';
      case MODAL_TYPES.ORDER:
        return 'Registrar pedido';
      default:
        return '';
    }
  });
  private readonly currencyFormatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });
  readonly productColumns: readonly TableColumn<CatalogProduct>[] = [
    { key: 'nombre', header: 'Producto', align: 'start' },
    { key: 'sku', header: 'SKU' },
    {
      key: 'categoria',
      header: 'Categoría',
      formatter: (value) => (typeof value === 'string' && value.trim() ? value : 'Sin categoría'),
    },
    {
      key: 'precio',
      header: 'Precio',
      type: 'currency',
      formatter: (_value, product) => this.formatCurrency(product.precio_oferta ?? product.precio),
    },
    {
      key: 'stock',
      header: 'Stock',
      type: 'number',
      formatter: (value) => (typeof value === 'number' ? String(value) : '0'),
    },
    { key: 'estado', header: 'Estado' },
  ];
  readonly orderColumns: readonly TableColumn<Record<string, unknown>>[] = [
    { key: 'reference', header: '# Orden', align: 'start' },
    { key: 'date', header: 'Fecha' },
    { key: 'customer', header: 'Nombre' },
    { key: 'category', header: 'Categoría' },
    { key: 'status', header: 'Estado' },
    { key: 'quantity', header: 'Cantidad', type: 'number' },
    {
      key: 'total',
      header: 'Total',
      type: 'currency',
      formatter: (value) => this.formatCurrency(value),
    },
    { key: 'actions', header: 'Acciones' },
  ];
  readonly recentOrders: readonly Record<string, unknown>[] = [];

  abrirModal(tipo: ModalType): void {
    this.modalActual.set(tipo);
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
  }

  selectSection(section: string): void {
    this.selectedSection.set(section);

    if (section === 'dashboard' && !this.metrics() && !this.metricsLoading()) {
      this.loadMetrics();
    }

    if (section === 'products' && !this.products() && !this.productsLoading()) {
      this.loadProducts();
    }
  }

  retryMetrics(): void {
    this.loadMetrics();
  }

  retryProducts(): void {
    this.products.set(null);
    this.loadProducts();
  }

  productStatusLabel(status: unknown): string {
    return status === 1 ? 'Activo' : 'Inactivo';
  }

  productStatusVariant(status: unknown): BadgeVariant {
    return status === 1 ? 'success' : 'neutral';
  }

  private formatCurrency(value: unknown): string {
    const amount =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim()
          ? Number(value)
          : Number.NaN;

    return Number.isFinite(amount) ? this.currencyFormatter.format(amount) : '—';
  }

  private loadMetrics(): void {
    this.metricsLoading.set(true);
    this.metricsError.set(null);

    this.metricsService.getMetrics().subscribe({
      next: (metrics) => {
        this.metrics.set(metrics);
        this.metricsLoading.set(false);
      },
      error: (error: unknown) => {
        this.metricsLoading.set(false);
        this.metricsError.set(
          error instanceof HttpErrorResponse && error.status === 403
            ? 'Tu cuenta no tiene permiso para ver estas métricas.'
            : 'No se pudieron cargar las métricas. Intenta de nuevo.',
        );
      },
    });
  }

  private loadProducts(): void {
    this.productsLoading.set(true);
    this.productsError.set(null);

    this.catalogService.getProducts().subscribe({
      next: ({ items }) => {
        this.products.set(items);
        this.productsLoading.set(false);
      },
      error: () => {
        this.productsLoading.set(false);
        this.productsError.set('No se pudieron cargar los productos. Intenta de nuevo.');
      },
    });
  }
}
