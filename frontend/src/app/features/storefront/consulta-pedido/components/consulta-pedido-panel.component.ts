import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { AppBadgeComponent } from '../../../../shared/components/atoms/app-badge/app-badge.component';
import type { AppBadgeVariant } from '../../../../shared/components/atoms/app-badge/app-badge.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import { AppCardComponent } from '../../../../shared/components/molecules/app-card/app-card.component';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import type {
  EstadoPagoConsulta,
  EstadoPedidoConsultado,
  EstadoPedidoConsulta,
} from '../modelos/consulta-pedido.models';
import { ConsultaPedidoService } from '../services/consulta-pedido.service';

interface EstadoPresentacion {
  label: string;
  variant: AppBadgeVariant;
  description: string;
}

const ESTADOS_PEDIDO: Record<EstadoPedidoConsulta, EstadoPresentacion> = {
  pendiente_pago: {
    label: 'Pago por revisar',
    variant: 'warning',
    description: 'Recibimos tu pedido y el comprobante está pendiente de validación.',
  },
  pago_confirmado: {
    label: 'Pago confirmado',
    variant: 'success',
    description: 'El pago fue confirmado. Estamos preparando los siguientes pasos de tu pedido.',
  },
  en_preparacion: {
    label: 'En preparación',
    variant: 'info',
    description: 'Tu pedido está siendo preparado.',
  },
  listo_para_envio: {
    label: 'Listo para envío',
    variant: 'brand',
    description: 'Tu pedido está listo. Pronto recibirás novedades sobre la entrega.',
  },
  enviado: {
    label: 'Enviado',
    variant: 'info',
    description: 'Tu pedido fue despachado.',
  },
  entregado: {
    label: 'Entregado',
    variant: 'success',
    description: 'El pedido figura como entregado. ¡Gracias por comprar en Design Lila!',
  },
  cancelado: {
    label: 'Pedido cancelado',
    variant: 'danger',
    description: 'Este pedido fue cancelado. Si necesitas ayuda, escríbenos a contacto@designlila.com.',
  },
  reembolsado: {
    label: 'Pedido reembolsado',
    variant: 'neutral',
    description: 'El pedido figura como reembolsado. Para más información, contáctanos.',
  },
};

const ESTADOS_PAGO: Record<Exclude<EstadoPagoConsulta, null>, EstadoPresentacion> = {
  pendiente: {
    label: 'Pendiente',
    variant: 'warning',
    description: 'El pago todavía no tiene un comprobante reportado.',
  },
  reportado: {
    label: 'En revisión',
    variant: 'warning',
    description: 'Recibimos tu comprobante. Nuestro equipo está revisando el pago.',
  },
  aprobado: {
    label: 'Pago aprobado',
    variant: 'success',
    description: 'El pago fue aprobado.',
  },
  rechazado: {
    label: 'Pago rechazado',
    variant: 'danger',
    description: 'No fue posible aprobar el pago. Contáctanos para recibir ayuda.',
  },
};

@Component({
  selector: 'app-consulta-pedido-panel',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppBadgeComponent,
    AppButtonComponent,
    AppInputComponent,
    AppCardComponent,
    AppErrorMessageComponent,
    AppPageHeaderComponent,
  ],
  templateUrl: './consulta-pedido-panel.component.html',
  styleUrl: './consulta-pedido-panel.component.scss',
})
export class ConsultaPedidoPanelComponent {
  private readonly consultaPedido = inject(ConsultaPedidoService);
  private readonly mensajeError = inject(MensajeErrorService);

  protected readonly pedido = signal<EstadoPedidoConsultado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly estadoPedido = computed(() => {
    const pedido = this.pedido();
    return pedido ? ESTADOS_PEDIDO[pedido.status] : null;
  });
  protected readonly estadoPago = computed(() => {
    const estado = this.pedido()?.payment_status;
    return estado ? ESTADOS_PAGO[estado] : null;
  });

  protected readonly formulario = new FormGroup({
    referencia: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(40)],
    }),
  });

  protected consultar(): void {
    this.enviado.set(true);
    this.error.set(null);
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.cargando()) return;

    const referencia = this.formulario.controls.referencia.value.trim().toUpperCase();
    this.pedido.set(null);
    this.cargando.set(true);
    this.consultaPedido
      .consultar(referencia)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (pedido) => this.pedido.set(pedido),
        error: (error: unknown) => {
          this.error.set(
            error instanceof HttpErrorResponse && error.status === 404
              ? 'No encontramos un pedido con ese número. Revisa la referencia en el correo de confirmación e inténtalo de nuevo.'
              : this.mensajeError.obtener(error, {
                  conexion: 'No se pudo consultar el pedido. Revisa tu conexión e inténtalo de nuevo.',
                  servidor: 'No fue posible consultar el pedido en este momento. Inténtalo más tarde.',
                  generico: 'No fue posible consultar el pedido. Verifica el número e inténtalo de nuevo.',
                }),
          );
        },
      });
  }

  protected consultarOtro(): void {
    this.pedido.set(null);
    this.error.set(null);
    this.formulario.reset();
    this.enviado.set(false);
  }

  protected errorReferencia(): string | null {
    const control = this.formulario.controls.referencia;
    if (!this.enviado() || control.valid) return null;
    if (control.hasError('required')) return 'Escribe el número de pedido.';
    if (control.hasError('maxlength')) return 'El número de pedido no puede superar 40 caracteres.';
    return 'Revisa el número de pedido.';
  }
}
