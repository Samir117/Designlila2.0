import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { AdminAuthService } from '../../../../core/auth/admin-auth.service';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppCardComponent } from '../../../../shared/components/molecules/app-card/app-card.component';
import { AppNavigationItemComponent } from '../../../../shared/components/molecules/app-navigation-item/app-navigation-item.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { BlogsManagementComponent } from '../components/blogs-management/blogs-management.component';
import { DashboardOverviewComponent } from '../components/dashboard-overview/dashboard-overview.component';
import { DigitalProductsComponent } from '../components/digital-products/digital-products.component';
import { OrdersManagementComponent } from '../components/orders-management/orders-management.component';
import { ProductsManagementComponent } from '../components/products-management/products-management.component';
import { ShippingRatesComponent } from '../components/shipping-rates/shipping-rates.component';
import { CategoriaManagement } from '../components/categoria-management/categoria-management';

type AdminSection =
  'dashboard' | 'productos' | 'blogs' | 'pedidos' | 'digitales' | 'tarifas_de_envio' | 'categoria';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    AppButtonComponent,
    AppCardComponent,
    AppNavigationItemComponent,
    AppPageHeaderComponent,
    AppErrorMessageComponent,
    BlogsManagementComponent,
    DashboardOverviewComponent,
    DigitalProductsComponent,
    OrdersManagementComponent,
    ProductsManagementComponent,
    ShippingRatesComponent,
    CategoriaManagement,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  protected readonly menuSelected = signal<AdminSection>('dashboard');
  private readonly auth = inject(AdminAuthService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly router = inject(Router);
  protected readonly isLoggingOut = signal(false);
  protected readonly logoutError = signal<string | null>(null);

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
        error: (error: unknown) =>
          this.logoutError.set(
            this.mensajeError.obtener(error, {
              generico: 'No se pudo cerrar la sesión. Inténtalo de nuevo.',
            }),
          ),
      });
  }
}
