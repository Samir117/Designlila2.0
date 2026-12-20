import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import type { EstadoPedidoConsultado } from '../modelos/consulta-pedido.models';

@Injectable({ providedIn: 'root' })
export class ConsultaPedidoService {
  private readonly api = inject(ApiService);

  /**
   *
   * @param reference
   * @returns
   */
  consultar(reference: string): Observable<EstadoPedidoConsultado> {
    return this.api.get<EstadoPedidoConsultado>(`/orders/${encodeURIComponent(reference)}/status`);
  }
}
