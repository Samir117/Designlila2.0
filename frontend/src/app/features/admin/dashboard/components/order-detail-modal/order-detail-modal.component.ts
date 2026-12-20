import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMPTY, catchError, finalize, switchMap, tap } from 'rxjs';
import { AdminAuthService } from '../../../../../core/auth/admin-auth.service';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import {
  AppSelectComponent,
  type AppSelectOption,
} from '../../../../../shared/components/atoms/app-select/app-select.component';
import { AppTextareaComponent } from '../../../../../shared/components/atoms/app-textarea/app-textarea.component';
import { AppModalComponent } from '../../../../../shared/components/molecules/app-modal/app-modal.component';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import type {
  ArticuloPedido,
  CambioEstadoEnvio,
  CambioEstadoPedido,
  EstadoEnvioPedido,
  EstadoPedido,
  PagoPedido,
  PedidoDetalle,
  RevisionPagoResponse,
} from '../../modelos/pedidos.models';
import { PedidosService } from '../../services/pedidos.service';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';

type OpcionCambioEstado =
  | { status: EstadoPedido; label: string; route: 'pedido' }
  | { status: EstadoEnvioPedido; label: string; route: 'envio' };

type AccionRevisionPago = 'aprobar' | 'rechazar';

interface RevisionPagoPendiente {
  paymentId: number;
  action: AccionRevisionPago;
  fromStatusSelection: boolean;
}

const LABELS_ESTADO: Record<EstadoPedido, string> = {
  pendiente_pago: 'Pendiente de pago',
  pago_confirmado: 'Pago confirmado',
  en_preparacion: 'En preparación',
  listo_para_envio: 'Listo para envío',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
};

const SIGUIENTE_ESTADO_ENVIO: Partial<Record<EstadoPedido, EstadoEnvioPedido>> = {
  pago_confirmado: 'en_preparacion',
  en_preparacion: 'listo_para_envio',
  listo_para_envio: 'enviado',
  enviado: 'entregado',
};

const ESTADOS_CANCELABLES: readonly EstadoPedido[] = [
  'pendiente_pago',
  'pago_confirmado',
  'en_preparacion',
  'listo_para_envio',
];

const ESTADOS_REEMBOLSABLES: readonly EstadoPedido[] = [
  'pago_confirmado',
  'en_preparacion',
  'listo_para_envio',
  'enviado',
  'entregado',
  'cancelado',
];

@Component({
  selector: 'app-order-detail-modal',
  standalone: true,
  imports: [
    AppModalComponent,
    AppButtonComponent,
    AppSelectComponent,
    AppTextareaComponent,
    AppSkeletonComponent,
    DatePipe,
    MonedaPipe,
    ReactiveFormsModule,
  ],
  templateUrl: './order-detail-modal.component.html',
  styleUrl: './order-detail-modal.component.scss',
})
export class OrderDetailModalComponent {
  readonly open = input(false);
  readonly orderId = input<number | null>(null);
  readonly close = output<void>();
  readonly updated = output<void>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AdminAuthService);
  private readonly pedidosService = inject(PedidosService);
  private readonly mensajeError = inject(MensajeErrorService);
  private receiptRequestVersion = 0;

  protected readonly pedido = signal<PedidoDetalle | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly loadError = signal('');
  protected readonly statusError = signal('');
  protected readonly refreshError = signal('');
  protected readonly statusSuccess = signal('');
  protected readonly scheduleError = signal('');
  protected readonly scheduleSuccess = signal('');
  protected readonly isSavingSchedule = signal(false);
  protected readonly pendingPaymentReview = signal<RevisionPagoPendiente | null>(null);
  protected readonly isReviewingPayment = signal<number | null>(null);
  protected readonly paymentReviewError = signal('');
  protected readonly paymentReviewSuccess = signal('');
  protected readonly paymentRefreshError = signal('');
  protected readonly isLoadingReceipt = signal<number | null>(null);
  protected readonly receiptPaymentId = signal<number | null>(null);
  protected readonly receiptUrl = signal<string | null>(null);
  protected readonly receiptMime = signal<string | null>(null);
  protected readonly receiptError = signal('');

  protected readonly form = new FormGroup({
    status: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    comment: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(65535)],
    }),
  });

  protected readonly scheduleForm = new FormGroup({
    scheduledDeliveryDate: new FormControl('', { nonNullable: true }),
  });

  protected readonly paymentReviewForm = new FormGroup({
    comment: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(65535)],
    }),
  });

  protected readonly availableTransitions = computed(() => {
    const pedido = this.pedido();
    if (!pedido) {
      return [];
    }

    const permissions = this.auth.user()?.permissions ?? [];
    const transitions: OpcionCambioEstado[] = [];
    const hasApprovedPayment = pedido.payments.some((payment) => payment.estado === 'aprobado');

    if (pedido.origen === 'manual') {
      if (!permissions.includes('pedidos.gestionar')) {
        return transitions;
      }

      if (pedido.estado === 'pendiente_pago') {
        if (pedido.payments.some((payment) => this.canReviewPayment(payment))) {
          transitions.push({
            status: 'pago_confirmado',
            label: LABELS_ESTADO.pago_confirmado,
            route: 'pedido',
          });
        }
        if (ESTADOS_CANCELABLES.includes(pedido.estado)) {
          transitions.push({
            status: 'cancelado',
            label: LABELS_ESTADO.cancelado,
            route: 'pedido',
          });
        }
      } else if (pedido.estado !== 'cancelado' && pedido.estado !== 'reembolsado') {
        for (const status of Object.keys(LABELS_ESTADO) as EstadoPedido[]) {
          if (status === pedido.estado || status === 'pendiente_pago') {
            continue;
          }
          if (status === 'cancelado' && !ESTADOS_CANCELABLES.includes(pedido.estado)) {
            continue;
          }
          if (status === 'reembolsado' && !ESTADOS_REEMBOLSABLES.includes(pedido.estado)) {
            continue;
          }
          if (status === 'pago_confirmado' && !hasApprovedPayment) {
            continue;
          }

          transitions.push({ status, label: LABELS_ESTADO[status], route: 'pedido' });
        }
      }

      if (
        hasApprovedPayment &&
        ESTADOS_REEMBOLSABLES.includes(pedido.estado) &&
        !transitions.some((transition) => transition.status === 'reembolsado')
      ) {
        transitions.push({
          status: 'reembolsado',
          label: LABELS_ESTADO.reembolsado,
          route: 'pedido',
        });
      }

      return transitions;
    }

    const nextShippingStatus = SIGUIENTE_ESTADO_ENVIO[pedido.estado];

    if (pedido.requiere_envio === 1 && nextShippingStatus) {
      if (permissions.includes('envios.gestionar')) {
        transitions.push({
          status: nextShippingStatus,
          label: LABELS_ESTADO[nextShippingStatus],
          route: 'envio',
        });
      } else if (permissions.includes('pedidos.gestionar')) {
        transitions.push({
          status: nextShippingStatus,
          label: LABELS_ESTADO[nextShippingStatus],
          route: 'pedido',
        });
      }
    }

    if (permissions.includes('pedidos.gestionar')) {
      if (ESTADOS_CANCELABLES.includes(pedido.estado)) {
        transitions.push({
          status: 'cancelado',
          label: LABELS_ESTADO.cancelado,
          route: 'pedido',
        });
      }

      if (hasApprovedPayment && ESTADOS_REEMBOLSABLES.includes(pedido.estado)) {
        transitions.push({
          status: 'reembolsado',
          label: LABELS_ESTADO.reembolsado,
          route: 'pedido',
        });
      }
    }

    return transitions;
  });

  protected readonly statusOptions = computed<AppSelectOption[]>(() =>
    this.availableTransitions().map(({ status, label }) => ({
      value: status,
      label,
    })),
  );

  protected readonly canManageOrder = computed(
    () => this.auth.user()?.permissions.includes('pedidos.gestionar') ?? false,
  );

  protected readonly canManageShipping = computed(
    () => this.auth.user()?.permissions.includes('envios.gestionar') ?? false,
  );

  protected readonly canValidatePayments = computed(
    () => this.auth.user()?.permissions.includes('pagos.validar') ?? false,
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      const url = this.receiptUrl();
      if (url) {
        URL.revokeObjectURL(url);
      }
    });

    effect((onCleanup) => {
      const id = this.orderId();
      if (!this.open() || id === null) {
        untracked(() => this.clearPaymentReceipt());
        this.pedido.set(null);
        this.scheduleForm.reset({ scheduledDeliveryDate: '' });
        this.scheduleError.set('');
        this.scheduleSuccess.set('');
        this.loadError.set('');
        this.resetStatusForm();
        this.resetPaymentReview();
        return;
      }

      untracked(() => this.clearPaymentReceipt());
      this.pedido.set(null);
      this.scheduleForm.reset({ scheduledDeliveryDate: '' });
      this.scheduleError.set('');
      this.scheduleSuccess.set('');
      this.loadError.set('');
      this.statusError.set('');
      this.refreshError.set('');
      this.statusSuccess.set('');
      this.paymentReviewError.set('');
      this.paymentReviewSuccess.set('');
      this.paymentRefreshError.set('');
      this.resetPaymentReview();
      this.isLoading.set(true);

      const subscription = this.pedidosService
        .getPedido(id)
        .pipe(finalize(() => this.isLoading.set(false)))
        .subscribe({
          next: (pedido) => this.setPedido(pedido),
          error: (error: unknown) => {
            this.loadError.set(this.mensajeError.obtener(error));
          },
        });

      onCleanup(() => subscription.unsubscribe());
    });
  }

  protected closeModal(): void {
    if (
      !this.isSaving() &&
      !this.isSavingSchedule() &&
      this.isReviewingPayment() === null
    ) {
      this.close.emit();
    }
  }

  protected hayCambiosSinGuardar(): boolean {
    return (
      !this.isLoading() &&
      !this.isSaving() &&
      !this.isSavingSchedule() &&
      this.isReviewingPayment() === null &&
      (this.form.dirty || this.scheduleForm.dirty || this.paymentReviewForm.dirty)
    );
  }

  protected retryLoad(): void {
    const id = this.orderId();
    if (id === null || this.isLoading()) {
      return;
    }

    this.loadError.set('');
    this.isLoading.set(true);
    this.pedidosService
      .getPedido(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (pedido) => this.setPedido(pedido),
        error: (error: unknown) => this.loadError.set(this.mensajeError.obtener(error)),
      });
  }

  protected saveStatus(): void {
    this.form.markAllAsTouched();
    const pedido = this.pedido();
    const transition = this.availableTransitions().find(
      ({ status }) => status === this.form.controls.status.value,
    );
    if (!pedido || !transition || this.form.invalid || this.isSaving()) {
      return;
    }

    const comment = this.form.controls.comment.value.trim() || null;

    this.statusError.set('');
    this.refreshError.set('');
    this.statusSuccess.set('');

    if (
      pedido.origen === 'manual' &&
      transition.status === 'pago_confirmado' &&
      !pedido.payments.some((payment) => payment.estado === 'aprobado')
    ) {
      const payment = pedido.payments.find((item) => this.canReviewPayment(item));
      if (!payment) {
        this.statusError.set('Aprueba el pago antes de confirmar el pedido.');
        return;
      }
      this.requestPaymentReview(payment.id, 'aprobar', true, comment ?? '');
      this.resetStatusForm();
      return;
    }

    this.isSaving.set(true);

    const update =
      transition.route === 'envio'
        ? this.pedidosService.cambiarEstadoEnvio(pedido.id, {
            status: transition.status,
            observations: comment,
          } satisfies CambioEstadoEnvio)
        : this.pedidosService.cambiarEstado(pedido.id, {
            status: transition.status,
            comment,
          } satisfies CambioEstadoPedido);

    update
      .pipe(
        tap(() => {
          this.updated.emit();
          this.statusSuccess.set('El estado del pedido se actualizó.');
        }),
        switchMap(() =>
          this.pedidosService.getPedido(pedido.id).pipe(
            catchError((error: unknown) => {
              this.refreshError.set(
                `El estado se guardó, pero no se pudo recargar el detalle. ${this.mensajeError.obtener(error)}`,
              );
              return EMPTY;
            }),
          ),
        ),
        finalize(() => this.isSaving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (pedidoActualizado) => {
          this.setPedido(pedidoActualizado);
          this.resetStatusForm();
        },
        error: (error: unknown) => {
          this.statusError.set(this.mensajeError.obtener(error));
        },
      });
  }

  protected canReviewPayment(payment: PagoPedido): boolean {
    const pedido = this.pedido();
    if (!pedido || !this.canValidatePayments() || pedido.estado !== 'pendiente_pago') {
      return false;
    }

    return (
      payment.estado === 'reportado' ||
      (pedido.origen === 'manual' && payment.estado === 'pendiente')
    );
  }

  protected saveScheduledDeliveryDate(order: PedidoDetalle): void {
    if (!this.canManageOrder() || !order.scheduled_date || this.isSavingSchedule()) {
      return;
    }

    const deliveryDate = this.scheduleForm.controls.scheduledDeliveryDate.value || null;
    if (deliveryDate !== null && deliveryDate < order.scheduled_date) {
      this.scheduleError.set('La fecha de entrega no puede ser anterior al agendamiento.');
      return;
    }

    this.scheduleError.set('');
    this.scheduleSuccess.set('');
    this.isSavingSchedule.set(true);
    this.pedidosService
      .actualizarEntregaProgramada(order.id, { scheduled_delivery_date: deliveryDate })
      .pipe(
        tap(() => {
          this.scheduleSuccess.set('La fecha de entrega programada se guardó.');
          this.updated.emit();
        }),
        switchMap(() =>
          this.pedidosService.getPedido(order.id).pipe(
            catchError((error: unknown) => {
              this.refreshError.set(
                `La fecha se guardó, pero no se pudo recargar el detalle. ${this.mensajeError.obtener(error)}`,
              );
              return EMPTY;
            }),
          ),
        ),
        finalize(() => this.isSavingSchedule.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updatedOrder) => this.setPedido(updatedOrder),
        error: (error: unknown) => this.scheduleError.set(this.mensajeError.obtener(error)),
      });
  }

  protected requestPaymentReview(
    paymentId: number,
    action: AccionRevisionPago,
    fromStatusSelection = false,
    comment = '',
  ): void {
    const payment = this.pedido()?.payments.find((item) => item.id === paymentId);
    if (!payment || !this.canReviewPayment(payment) || this.isReviewingPayment() !== null) {
      return;
    }

    this.paymentReviewError.set('');
    this.paymentReviewSuccess.set('');
    this.paymentRefreshError.set('');
    this.paymentReviewForm.reset({ comment });
    this.pendingPaymentReview.set({ paymentId, action, fromStatusSelection });
  }

  protected cancelPaymentReview(): void {
    if (this.isReviewingPayment() !== null) {
      return;
    }

    if (this.pendingPaymentReview()?.fromStatusSelection) {
      this.resetStatusForm();
    }
    this.resetPaymentReview();
  }

  protected confirmPaymentReview(): void {
    this.paymentReviewForm.markAllAsTouched();
    const pending = this.pendingPaymentReview();
    const pedido = this.pedido();
    const payment = pedido?.payments.find((item) => item.id === pending?.paymentId);
    if (
      !pending ||
      !pedido ||
      !payment ||
      !this.canReviewPayment(payment) ||
      this.paymentReviewForm.invalid ||
      this.isReviewingPayment() !== null
    ) {
      return;
    }

    const comment = this.paymentReviewForm.controls.comment.value.trim() || null;
    const review =
      pending.action === 'aprobar'
        ? this.pedidosService.aprobarPago(pending.paymentId, { comment })
        : this.pedidosService.rechazarPago(pending.paymentId, { comment });

    this.paymentReviewError.set('');
    this.paymentReviewSuccess.set('');
    this.paymentRefreshError.set('');
    this.isReviewingPayment.set(pending.paymentId);

    review
      .pipe(
        tap((result) => {
          this.paymentReviewSuccess.set(this.paymentReviewMessage(pending.action, result));
          if (pending.fromStatusSelection) {
            this.statusSuccess.set('Pago aprobado y estado del pedido actualizado.');
            this.resetStatusForm();
          }
          this.pendingPaymentReview.set(null);
          this.paymentReviewForm.reset({ comment: '' });
          this.updated.emit();
        }),
        switchMap(() =>
          this.pedidosService.getPedido(pedido.id).pipe(
            catchError((error: unknown) => {
              this.paymentRefreshError.set(
                `La revisión se guardó, pero no se pudo actualizar el detalle. ${this.mensajeError.obtener(error)}`,
              );
              return EMPTY;
            }),
          ),
        ),
        finalize(() => this.isReviewingPayment.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (pedidoActualizado) => this.setPedido(pedidoActualizado),
        error: (error: unknown) => {
          if (pending.action === 'aprobar' && this.approvalCommittedDespiteError(error)) {
            this.paymentReviewSuccess.set(
              'El pago se aprobó, pero falló el envío del correo de entrega digital. El pedido ya quedó confirmado.',
            );
            if (pending.fromStatusSelection) {
              this.statusSuccess.set('El pago se aprobó y el pedido quedó confirmado.');
              this.resetStatusForm();
            }
            this.pendingPaymentReview.set(null);
            this.paymentReviewForm.reset({ comment: '' });
            this.updated.emit();
            this.refreshAfterCommittedApproval(pedido.id);
            return;
          }

          this.paymentReviewError.set(this.mensajeError.obtener(error));
        },
      });
  }

  protected showPaymentReceipt(paymentId: number): void {
    if (
      this.isLoadingReceipt() !== null ||
      (this.receiptPaymentId() === paymentId && this.receiptUrl() !== null)
    ) {
      return;
    }

    this.clearPaymentReceipt();
    const requestVersion = this.receiptRequestVersion;
    this.receiptPaymentId.set(paymentId);
    this.receiptError.set('');
    this.isLoadingReceipt.set(paymentId);
    this.pedidosService
      .getComprobantePago(paymentId)
      .pipe(
        finalize(() => {
          if (requestVersion === this.receiptRequestVersion) {
            this.isLoadingReceipt.set(null);
          }
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          if (
            requestVersion === this.receiptRequestVersion &&
            this.open() &&
            this.orderId() !== null &&
            this.receiptPaymentId() === paymentId
          ) {
            this.receiptUrl.set(URL.createObjectURL(receipt));
            this.receiptMime.set(receipt.type);
          }
        },
        error: (error: unknown) => {
          if (requestVersion === this.receiptRequestVersion) {
            this.receiptError.set(this.mensajeError.obtener(error));
          }
        },
      });
  }

  protected estadoLabel(estado: EstadoPedido): string {
    return LABELS_ESTADO[estado];
  }

  protected atributosVariante(articulo: ArticuloPedido): string | null {
    const attributes = articulo.atributos_variante;
    if (!attributes) {
      return null;
    }
    if (typeof attributes === 'string') {
      return attributes;
    }

    return Object.entries(attributes)
      .map(([name, value]) => `${name}: ${String(value)}`)
      .join(' · ');
  }

  private setPedido(pedido: PedidoDetalle): void {
    this.pedido.set(pedido);
    this.scheduleForm.reset({ scheduledDeliveryDate: pedido.scheduled_delivery_date ?? '' });
    this.scheduleError.set('');
  }

  private paymentReviewMessage(action: AccionRevisionPago, result: RevisionPagoResponse): string {
    if (action === 'rechazar') {
      return 'Pago rechazado. El pedido permanece pendiente de pago.';
    }
    if (result.digital_delivery === 'manual_required') {
      return `Pago aprobado. Hay ${result.manual_digital_items} artículo(s) digital(es) que requieren entrega manual.`;
    }

    return 'Pago aprobado. El pedido pasó a Pago confirmado.';
  }

  private approvalCommittedDespiteError(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse) || error.status !== 502) {
      return false;
    }

    const response = error.error;
    if (typeof response !== 'object' || response === null || !('error' in response)) {
      return false;
    }
    const apiError = response.error;
    if (typeof apiError !== 'object' || apiError === null || !('details' in apiError)) {
      return false;
    }
    const details = apiError.details;
    return (
      typeof details === 'object' &&
      details !== null &&
      'payment_status' in details &&
      details.payment_status === 'aprobado'
    );
  }

  private refreshAfterCommittedApproval(orderId: number): void {
    this.pedidosService
      .getPedido(orderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pedido) => this.setPedido(pedido),
        error: (error: unknown) => {
          this.paymentRefreshError.set(
            `El pago se aprobó, pero no se pudo actualizar el detalle. ${this.mensajeError.obtener(error)}`,
          );
        },
      });
  }

  private clearPaymentReceipt(): void {
    this.receiptRequestVersion += 1;
    const url = this.receiptUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
    this.receiptUrl.set(null);
    this.receiptMime.set(null);
    this.receiptPaymentId.set(null);
    this.isLoadingReceipt.set(null);
    this.receiptError.set('');
  }

  private resetPaymentReview(): void {
    this.pendingPaymentReview.set(null);
    this.paymentReviewForm.reset({ comment: '' });
  }

  private resetStatusForm(): void {
    this.form.reset({ status: '', comment: '' });
  }
}
