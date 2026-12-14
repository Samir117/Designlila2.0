import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import type {
  CrearPedidoCheckoutInput,
  EstadoPedidoCheckout,
  PagoCheckoutReportado,
  PedidoCheckoutFinalizado,
  ReportePagoCheckout,
} from '../modelos/checkout.models';

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private readonly api = inject(ApiService);

  finalizarCheckout(order: CrearPedidoCheckoutInput, payment: Omit<ReportePagoCheckout, 'order_reference' | 'email'>): Observable<PedidoCheckoutFinalizado> {
    const formData = new FormData();
    formData.set('order', JSON.stringify(order));
    formData.set('method', payment.method);
    if (payment.transaction_reference) formData.set('transaction_reference', payment.transaction_reference);
    formData.set('receipt', payment.receipt, payment.receipt.name);
    return this.api.postFormDataPublic<PedidoCheckoutFinalizado>('/orders/checkout', formData);
  }

  reportarPago(input: ReportePagoCheckout): Observable<PagoCheckoutReportado> {
    const formData = new FormData();
    formData.set('order_reference', input.order_reference);
    formData.set('email', input.email);
    formData.set('method', input.method);
    if (input.transaction_reference) {
      formData.set('transaction_reference', input.transaction_reference);
    }
    formData.set('receipt', input.receipt, input.receipt.name);

    return this.api.postFormDataPublic<PagoCheckoutReportado>('/payments/report', formData);
  }

  consultarEstado(reference: string): Observable<EstadoPedidoCheckout> {
    return this.api.get<EstadoPedidoCheckout>(`/orders/${encodeURIComponent(reference)}/status`);
  }
}
