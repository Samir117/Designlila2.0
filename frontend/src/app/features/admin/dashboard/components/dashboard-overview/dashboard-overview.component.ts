import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppIconComponent } from '../../../../../shared/components/atoms/app-icon/app-icon.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import type {
  MetricasDashboard,
  ProductoMasVendido,
} from '../../modelos/metricas.models';
import { MetricasService } from '../../services/metricas.service';

interface TarjetaMetrica {
  label: string;
  value: number | string;
  icon: string;
  format: 'number' | 'currency';
  detail: string;
}

@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [
    AppIconComponent,
    AppButtonComponent,
    AppSkeletonComponent,
    AppCardComponent,
    AppErrorMessageComponent,
    AppPageHeaderComponent,
    MonedaPipe,
    DecimalPipe,
  ],
  templateUrl: './dashboard-overview.component.html',
  styleUrl: './dashboard-overview.component.scss',
})
export class DashboardOverviewComponent implements OnInit {
  protected readonly metricas = signal<MetricasDashboard | null>(null);
  protected readonly productosMasVendidos = signal<ProductoMasVendido[]>([]);
  protected readonly cargandoMetricas = signal(true);
  protected readonly cargandoProductos = signal(true);
  protected readonly errorMetricas = signal<string | null>(null);
  protected readonly errorProductos = signal<string | null>(null);
  protected readonly marcadoresCarga = [1, 2, 3, 4, 5];

  protected readonly tarjetasResumen = computed<readonly TarjetaMetrica[]>(() => {
    const metricas = this.metricas();
    if (!metricas) return [];

    return [
      {
        label: 'Pagos aprobados',
        value: metricas.approved_payments_total,
        icon: 'badge-dollar-sign',
        format: 'currency',
        detail: 'Acumulado aprobado',
      },
      {
        label: 'Pedidos registrados',
        value: metricas.orders.total,
        icon: 'package',
        format: 'number',
        detail: 'En todos los estados',
      },
      {
        label: 'Pendientes de pago',
        value: metricas.orders.pending_payment,
        icon: 'clock-3',
        format: 'number',
        detail: 'Requieren seguimiento',
      },
      {
        label: 'Clientes',
        value: metricas.customers,
        icon: 'users-round',
        format: 'number',
        detail: 'Registrados en la tienda',
      },
      {
        label: 'Productos activos',
        value: metricas.active_products,
        icon: 'boxes',
        format: 'number',
        detail: `${metricas.total_products} en total`,
      },
    ];
  });

  protected readonly estadosPedido = computed(() => {
    const orders = this.metricas()?.orders;
    if (!orders) return [];

    return [
      { label: 'Pendientes de pago', total: orders.pending_payment },
      { label: 'Pago confirmado', total: orders.paid },
      { label: 'En preparación', total: orders.preparing },
      { label: 'Listos para envío', total: orders.ready_to_ship },
      { label: 'Enviados', total: orders.shipped },
      { label: 'Entregados', total: orders.delivered },
      { label: 'Cancelados', total: orders.cancelled },
    ];
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly metricasService = inject(MetricasService);
  private readonly mensajeError = inject(MensajeErrorService);

  ngOnInit(): void {
    this.cargarMetricas();
    this.cargarProductosMasVendidos();
  }

  protected cargarMetricas(): void {
    this.errorMetricas.set(null);
    this.cargandoMetricas.set(true);

    this.metricasService
      .getResumen()
      .pipe(
        finalize(() => this.cargandoMetricas.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (metricas) => this.metricas.set(metricas),
        error: (error: unknown) =>
          this.errorMetricas.set(
            this.mensajeError.obtener(error, {
              conexion: 'No se pudieron cargar las métricas. Verifica tu conexión e inténtalo de nuevo.',
              sinPermiso: 'Tu cuenta no tiene permiso para consultar estas métricas.',
              servidor: 'No se pudieron cargar las métricas. Inténtalo más tarde.',
              generico: 'No se pudieron cargar las métricas. Inténtalo de nuevo.',
            }),
          ),
      });
  }

  protected cargarProductosMasVendidos(): void {
    this.errorProductos.set(null);
    this.cargandoProductos.set(true);

    this.metricasService
      .getProductosMasVendidos()
      .pipe(
        finalize(() => this.cargandoProductos.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (productos) => this.productosMasVendidos.set(productos),
        error: (error: unknown) =>
          this.errorProductos.set(
            this.mensajeError.obtener(error, {
              conexion: 'No se pudo cargar el ranking. Verifica tu conexión e inténtalo de nuevo.',
              sinPermiso: 'Tu cuenta no tiene permiso para consultar estas métricas.',
              servidor: 'No se pudo cargar el ranking. Inténtalo más tarde.',
              generico: 'No se pudo cargar el ranking. Inténtalo de nuevo.',
            }),
          ),
      });
  }
}
