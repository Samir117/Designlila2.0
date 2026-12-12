import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import type {
  RolAdministrativo,
  UsuarioAdministrativo,
  UsuarioAdministrativoPayload,
} from '../modelos/usuarios.models';

@Injectable({ providedIn: 'root' })
export class UsuariosAdminService {
  private readonly api = inject(ApiService);
  private readonly administradorApi = inject(AdministradorApiService);

  listarRoles(): Observable<RolAdministrativo[]> {
    return this.api.get<RolAdministrativo[]>('/admin/roles');
  }

  listarUsuarios(): Observable<UsuarioAdministrativo[]> {
    return this.api.get<UsuarioAdministrativo[]>('/admin/users');
  }

  crearUsuario(payload: UsuarioAdministrativoPayload): Observable<UsuarioAdministrativo> {
    return this.administradorApi.post<UsuarioAdministrativoPayload, UsuarioAdministrativo>(
      '/admin/users',
      payload,
    );
  }

  actualizarUsuario(
    id: number,
    payload: UsuarioAdministrativoPayload,
  ): Observable<UsuarioAdministrativo> {
    return this.administradorApi.put<UsuarioAdministrativoPayload, UsuarioAdministrativo>(
      `/admin/users/${id}`,
      payload,
    );
  }
}

