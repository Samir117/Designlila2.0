import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AppCard, AppMenuItem, AppPageHeader, AppButton, AppTable, AppModal } from '../../../../shared/ui';
import { AdminMetrics } from '../../modelos/metrics.model';
import { MODAL_TYPES, type ModalType } from '../../modelos/modal.model';
import { AdminMetricsService } from '../../data-access/admin-metrics.service';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CurrencyPipe, AppPageHeader, AppCard, AppMenuItem, AppButton, AppTable, AppModal],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly metricsService = inject(AdminMetricsService);

  readonly selectedSection = signal<string | null>(null);
  readonly metrics = signal<AdminMetrics | null>(null);
  readonly metricsLoading = signal(false);
  readonly metricsError = signal<string | null>(null);
  readonly modalTypes = MODAL_TYPES;
  readonly modalAbierto = signal(false);
  readonly modalActual = signal<ModalType | null>(null);
  readonly columnas = [
    '# Orden',
    'Fecha',
    'Nombre',
    'Categoría',
    'Estado',
    'Cantidad',
    'Total',
    'Acciones',
  ];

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
  }

  retryMetrics(): void {
    this.loadMetrics();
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



}
