import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import { ApiService } from '../../../../core/api/api.service';
import type {
  CambioEstadoEnvio,
  CambioEstadoPedido,
  ActualizarEntregaProgramadaPedido,
  EstadoPedido,
  ListaPedidos,
  PedidoActualizado,
  PedidoDetalle,
  RevisionPagoRequest,
  RevisionPagoResponse,
} from '../modelos/pedidos.models';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly api = inject(ApiService);
  private readonly adminApi = inject(AdministradorApiService);
  private readonly endpoint = '/admin/orders';

  getPedidos(search = '', status: EstadoPedido | null = null): Observable<ListaPedidos> {
    const params = new URLSearchParams({ per_page: '100' });
    const query = search.trim();
    if (query) {
      params.set('search', query);
    }
    if (status) {
      params.set('status', status);
    }

    return this.api.get<ListaPedidos>(`${this.endpoint}?${params.toString()}`);
  }

  getPedido(id: number): Observable<PedidoDetalle> {
    return this.api.get<PedidoDetalle>(`${this.endpoint}/${id}`);
  }

  cambiarEstado(id: number, cambio: CambioEstadoPedido): Observable<PedidoActualizado> {
    return this.adminApi.post<CambioEstadoPedido, PedidoActualizado>(
      `${this.endpoint}/${id}/status`,
      cambio,
    );
  }

  actualizarEntregaProgramada(
    id: number,
    cambio: ActualizarEntregaProgramadaPedido,
  ): Observable<PedidoActualizado> {
    return this.adminApi.patch<ActualizarEntregaProgramadaPedido, PedidoActualizado>(
      `${this.endpoint}/${id}/schedule`,
      cambio,
    );
  }

  cambiarEstadoEnvio(id: number, cambio: CambioEstadoEnvio): Observable<PedidoActualizado> {
    return this.adminApi.patch<CambioEstadoEnvio, PedidoActualizado>(
      `${this.endpoint}/${id}/shipping`,
      cambio,
    );
  }

  aprobarPago(id: number, revision: RevisionPagoRequest): Observable<RevisionPagoResponse> {
    return this.adminApi.post<RevisionPagoRequest, RevisionPagoResponse>(
      `/admin/payments/${id}/approve`,
      revision,
    );
  }

  rechazarPago(id: number, revision: RevisionPagoRequest): Observable<RevisionPagoResponse> {
    return this.adminApi.post<RevisionPagoRequest, RevisionPagoResponse>(
      `/admin/payments/${id}/reject`,
      revision,
    );
  }

  getComprobantePago(id: number): Observable<Blob> {
    return this.api.getBlob(`/admin/payments/${id}/receipt`);
  }
}
