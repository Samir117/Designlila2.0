import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import {
  CambiarEstadoTarifaEnvio,
  CrearTarifaEnvio,
  ResultadoTarifaEnvio,
} from '../modelos/tarifasEnvio.models';

@Injectable({ providedIn: 'root' })
export class TarifasEnvioService {
  private readonly api = inject(ApiService);
  private readonly administradorApi = inject(AdministradorApiService);
  private readonly endpoint = '/admin';

  crear(payload: CrearTarifaEnvio): Observable<ResultadoTarifaEnvio> {
    return this.administradorApi.post<CrearTarifaEnvio, ResultadoTarifaEnvio>(
      `${this.endpoint}/shipping-rates`,
      payload,
    );
  }

  listar(): Observable<ResultadoTarifaEnvio[]> {
    return this.api.get<ResultadoTarifaEnvio[]>(`${this.endpoint}/shipping-rates`);
  }

  cambiarEstado(id: number, activo: boolean): Observable<ResultadoTarifaEnvio> {
    return this.administradorApi.patch<CambiarEstadoTarifaEnvio, ResultadoTarifaEnvio>(
      `${this.endpoint}/shipping-rates/${id}`,
      { active: activo },
    );
  }
}
