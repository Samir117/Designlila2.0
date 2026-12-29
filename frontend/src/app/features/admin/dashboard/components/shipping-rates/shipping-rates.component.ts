import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppBadgeComponent } from '../../../../../shared/components/atoms/app-badge/app-badge.component';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { ResultadoTarifaEnvio } from '../../modelos/tarifasEnvio.models';
import { TarifasEnvioService } from '../../services/tarifasEnvio.service';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import { requiredTextValidator } from '../../../../../shared/forms/required-text.validator';

@Component({
  selector: 'app-shipping-rates',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppErrorMessageComponent,
    AppInputComponent,
    AppPageHeaderComponent,
    AppTableComponent,
    AppSkeletonComponent,
    MonedaPipe,
  ],
  templateUrl: './shipping-rates.component.html',
  styleUrl: './shipping-rates.component.scss',
})
export class ShippingRatesComponent implements OnInit {
  private readonly tarifasEnvio = inject(TarifasEnvioService);
  private readonly mensajeError = inject(MensajeErrorService);

  protected readonly tarifas = signal<ResultadoTarifaEnvio[]>([]);
  protected readonly cargandoTarifas = signal(false);
  protected readonly idTarifaActualizando = signal<number | null>(null);
  protected readonly errorTarifas = signal<string | null>(null);
  protected readonly columnasTarifas = [
    'Ciudad',
    'Departamento',
    'Costo de Envio',
    'Estado',
    'Acciones',
  ];

  protected readonly formularioTarifa = new FormGroup({
    ciudad: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(100)],
    }),
    departamento: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(100)],
    }),
    costoEnvio: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
  });

  ngOnInit(): void {
    this.cargarTarifas();
  }

  protected ingresarTarifa(): void {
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

  private cargarTarifas(): void {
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
}
