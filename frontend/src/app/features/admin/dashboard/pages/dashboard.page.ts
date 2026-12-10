import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminAuthService } from '../../../../core/auth/admin-auth.service';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppCardComponent } from '../../../../shared/components/molecules/app-card/app-card.component';
import { AppNavigationItemComponent } from '../../../../shared/components/molecules/app-navigation-item/app-navigation-item.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { AppTableComponent } from '../../../../shared/components/molecules/app-table/app-table.component';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import { AppSelectComponent } from '../../../../shared/components/atoms/app-select/app-select.component';
import { ManualOrderModalComponent } from '../components/manual-order-modal/manual-order-modal.component';
import { TarifasEnvioService } from '../services/tarifasEnvio.service';
import { ResultadoTarifaEnvio } from '../modelos/tarifasEnvio.models';
type AdminSection =
  'dashboard' | 'productos' | 'blogs' | 'pedidos' | 'digitales' | 'tarifas_de_envio';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppBadgeComponent } from '../../../../shared/components/atoms/app-badge/app-badge.component';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';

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
    ReactiveFormsModule,
    AppBadgeComponent,
    AppErrorMessageComponent,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  protected readonly menuSelected = signal<AdminSection>('dashboard');
  private readonly auth = inject(AdminAuthService);
  private readonly mensajeError = inject(MensajeErrorService);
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
  protected readonly tarifas = signal<ResultadoTarifaEnvio[]>([]);
  protected readonly cargandoTarifas = signal(false);
  protected readonly idTarifaActualizando = signal<number | null>(null);
  protected readonly errorTarifas = signal<string | null>(null);
  readonly ciudadesenvio = ['Ciudad', 'Departamento', 'Costo de Envio', 'Estado', 'Acciones'];
  private readonly tarifasEnvio = inject(TarifasEnvioService);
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
  /**
   * Solo carga al abrir la sesion
   */
  protected selectSection(section: AdminSection): void {
    this.menuSelected.set(section);
    if (section === 'tarifas_de_envio') {
      this.cargarTarifas();
    }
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

  protected readonly formularioTarifa = new FormGroup({
    ciudad: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    departamento: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    costoEnvio: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
  });

  /**
   * Ingresa Tarifas
   * @returns
   */
  IngresarTarifa(): void {
    if (this.formularioTarifa.invalid) {
      this.formularioTarifa.markAllAsTouched();
      return;
    }

    this.errorTarifas.set(null);
    const valores = this.formularioTarifa.getRawValue();

    this.tarifasEnvio
      .crear({
        city: valores.ciudad.trim(),
        department: valores.departamento.trim(),
        shipping_cost: valores.costoEnvio,
        active: true,
      })
      .subscribe({
        next: () => {
          this.formularioTarifa.reset();
          this.cargarTarifas();
          alert('Tarifa Creada Existosamente');
        },
        error: (error: unknown) => {
          this.errorTarifas.set(this.mensajeError.obtener(error));
        },
      });
  }

  protected cargarTarifas(): void {
    this.errorTarifas.set(null);
    this.cargandoTarifas.set(true);

    this.tarifasEnvio.listar().subscribe({
      next: (tarifas) => {
        this.tarifas.set(tarifas);
        this.cargandoTarifas.set(false);
      },
      error: (error: unknown) => {
        this.cargandoTarifas.set(false);
        this.errorTarifas.set(this.mensajeError.obtener(error));
      },
    });
  }

  protected cambiarEstadoTarifa(tarifa: ResultadoTarifaEnvio): void {
    if (this.idTarifaActualizando() !== null) {
      return;
    }

    this.errorTarifas.set(null);
    this.idTarifaActualizando.set(tarifa.id);

    this.tarifasEnvio
      .cambiarEstado(tarifa.id, tarifa.active !== 1)
      .pipe(finalize(() => this.idTarifaActualizando.set(null)))
      .subscribe({
        next: () => this.cargarTarifas(),
        error: (error: unknown) => this.errorTarifas.set(this.mensajeError.obtener(error)),
      });
  }
}
