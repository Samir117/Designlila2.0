import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AppCard, AppMenuItem, AppPageHeader } from '../../../../shared/ui';
import { AdminMetrics, AdminMetricsService } from '../../data-access/admin-metrics.service';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, AppPageHeader, AppCard, AppMenuItem],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly metricsService = inject(AdminMetricsService);

  readonly selectedSection = signal<string | null>(null);
  readonly metrics = signal<AdminMetrics | null>(null);
  readonly metricsLoading = signal(false);
  readonly metricsError = signal<string | null>(null);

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
