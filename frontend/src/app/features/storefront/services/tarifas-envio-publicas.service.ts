import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import type { TarifaEnvioPublica } from '../modelos/tarifa-envio-publica.model';

@Injectable({ providedIn: 'root' })
export class TarifasEnvioPublicasService {
  private readonly api = inject(ApiService);

  listarDestinos(): Observable<TarifaEnvioPublica[]> {
    return this.api.get<TarifaEnvioPublica[]>('/shipping-rates');
  }
}
