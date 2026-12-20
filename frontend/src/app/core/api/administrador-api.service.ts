import { Injectable, inject } from '@angular/core';
import { Observable, switchMap } from 'rxjs';
import { AdminAuthService } from '../auth/admin-auth.service';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AdministradorApiService {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AdminAuthService);

  post<TSolicitud, TResult>(
    ruta: string,
    cuerpo: TSolicitud,
  ): Observable<TResult> {
    return this.auth.loadCsrfToken().pipe(
      switchMap((tokenCsrf) =>
        this.api.post<TSolicitud, TResult>(ruta, cuerpo, tokenCsrf),
      ),
    );
  }

  postFormData<TResult>(ruta: string, cuerpo: FormData): Observable<TResult> {
    return this.auth
      .loadCsrfToken()
      .pipe(switchMap((tokenCsrf) => this.api.postFormData<TResult>(ruta, cuerpo, tokenCsrf)));
  }

  patch<TSolicitud, TResult>(
    ruta: string,
    cuerpo: TSolicitud,
  ): Observable<TResult> {
    return this.auth.loadCsrfToken().pipe(
      switchMap((tokenCsrf) =>
        this.api.patch<TSolicitud, TResult>(ruta, cuerpo, tokenCsrf),
      ),
    );
  }

  put<TSolicitud, TResult>(ruta: string, cuerpo: TSolicitud): Observable<TResult> {
    return this.auth.loadCsrfToken().pipe(
      switchMap((tokenCsrf) => this.api.put<TSolicitud, TResult>(ruta, cuerpo, tokenCsrf)),
    );
  }

  delete<TResult>(ruta: string): Observable<TResult> {
    return this.auth
      .loadCsrfToken()
      .pipe(switchMap((tokenCsrf) => this.api.delete<TResult>(ruta, tokenCsrf)));
  }
}
