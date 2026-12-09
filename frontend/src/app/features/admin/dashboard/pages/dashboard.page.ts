import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminAuthService } from '../../../../core/auth/admin-auth.service';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppCardComponent } from '../../../../shared/components/molecules/app-card/app-card.component';
import { AppNavigationItemComponent } from '../../../../shared/components/molecules/app-navigation-item/app-navigation-item.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { AppTableComponent } from '../../../../shared/components/molecules/app-table/app-table.component';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import { AppSelectComponent } from '../../../../shared/components/atoms/app-select/app-select.component';
import { ManualOrderModalComponent } from '../components/manual-order-modal/manual-order-modal.component';

type AdminSection =
  'dashboard' | 'productos' | 'blogs' | 'pedidos' | 'digitales' | 'tarifas_de_envio';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    AppButtonComponent,
    AppCardComponent,
    AppNavigationItemComponent,
    AppPageHeaderComponent,
    AppIconComponent,
    AppTableComponent,
    AppInputComponent,
    AppSelectComponent,
    ManualOrderModalComponent,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  protected readonly menuSelected = signal<AdminSection>('dashboard');
  private readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);
  readonly opciones = [
    { value: '1', label: 'Ordenar A-Z' },
    { value: '2', label: 'Ordenar por fecha' },
  ];
  readonly opcionesEstado = [
    { value: '1', label: 'Todos los estados' },
    { value: '2', label: 'Pendientes' },
    { value: '3', label: 'Confirmados' },
    { value: '4', label: 'Cancelados' },
  ];

  readonly ciudadesenvio = ['Ciudad', 'Departamento', 'Costo de Envio', 'Estado'];
  protected readonly isLoggingOut = signal(false);
  protected readonly logoutError = signal<string | null>(null);
  protected readonly isOrderModalOpen = signal(false);
  protected readonly orderColumns = [
    'Referencia',
    'Fecha',
    'Cliente',
    'Estado',
    'Total',
    'Acciones',
  ];

  protected selectSection(section: AdminSection): void {
    this.menuSelected.set(section);
  }

  protected logout(): void {
    if (this.isLoggingOut()) {
      return;
    }

    this.isLoggingOut.set(true);
    this.logoutError.set(null);

    this.auth
      .logout()
      .pipe(finalize(() => this.isLoggingOut.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/admin/login'),
        error: () =>
          this.logoutError.set(
            'No se pudo cerrar la sesión. Verifica la conexión e inténtalo de nuevo.',
          ),
      });
  }
}
