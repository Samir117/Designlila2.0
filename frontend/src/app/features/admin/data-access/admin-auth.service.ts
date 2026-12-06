import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { AdminUser, AuthResponse, CsrfResponse } from '../modelos/auth.model';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  readonly user = signal<AdminUser | null>(null);
  private csrfToken: string | null = null;

  login(email: string, password: string): Observable<AdminUser> {
    return this.api.get<CsrfResponse>('auth/csrf').pipe(
      tap(({ token }) => (this.csrfToken = token)),
      switchMap(({ token }) =>
        this.api.post<AuthResponse, { email: string; password: string }>(
          'auth/login',
          { email, password },
          token,
        ),
      ),
      tap(({ user, csrf_token }) => {
        this.user.set(user);
        this.csrfToken = csrf_token;
      }),
      map(({ user }) => user),
    );
  }

  ensureUser(): Observable<boolean> {
    if (this.isLocalAdminPreviewEnabled()) {
      return of(true);
    }

    if (this.user()) {
      return of(true);
    }

    return this.api.get<AuthResponse>('auth/me').pipe(
      tap(({ user, csrf_token }) => {
        this.user.set(user);
        this.csrfToken = csrf_token;
      }),
      map(() => true),
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
          return throwError(() => error);
        }

        this.user.set(null);
        void this.router.navigate(['/admin/login']);
        return of(false);
      }),
    );
  }

  logout(): Observable<void> {
    const ensureToken = this.csrfToken
      ? of(this.csrfToken)
      : this.api.get<CsrfResponse>('auth/csrf').pipe(map(({ token }) => token));

    return ensureToken.pipe(
      switchMap((token) => this.api.post('auth/logout', {}, token)),
      map(() => undefined),
      tap(() => {
        this.user.set(null);
        this.csrfToken = null;
      }),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.user.set(null);
          this.csrfToken = null;
          return of(undefined);
        }

        return throwError(() => error);
      }),
    );
  }

  token(): string {
    if (!this.csrfToken) {
      throw new Error('Administrative session is not ready.');
    }

    return this.csrfToken;
  }

  private isLocalAdminPreviewEnabled(): boolean {
    if (!environment.localAdminMockAvailable) {
      return false;
    }

    const search = this.document.defaultView?.location.search ?? '';
    return new URLSearchParams(search).get('mockAdmin') === '1';
  }
}
