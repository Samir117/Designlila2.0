import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { ApiService } from '../api/api.service';
import { AdminUser } from './admin-user.model';

interface CsrfResponse {
  token: string;
}

interface SessionResponse {
  user: AdminUser;
  csrf_token: string;
}

type LoginResponse = SessionResponse;

interface LogoutResponse {
  logged_out: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly api = inject(ApiService);
  private readonly userState = signal<AdminUser | null>(null);
  private readonly csrfTokenState = signal<string | null>(null);

  readonly user = this.userState.asReadonly();

  loadCsrfToken(): Observable<string> {
    const currentToken = this.csrfTokenState();
    if (currentToken) {
      return of(currentToken);
    }

    return this.api.get<CsrfResponse>('/auth/csrf').pipe(
      tap(({ token }) => this.csrfTokenState.set(token)),
      map(({ token }) => token),
    );
  }

  login(email: string, password: string): Observable<AdminUser> {
    const csrfToken = this.csrfTokenState();
    if (!csrfToken) {
      return throwError(
        () => new Error('No se ha podido validar la solicitud de inicio de sesión.'),
      );
    }

    return this.api
      .post<{ email: string; password: string }, LoginResponse>(
        '/auth/login',
        { email, password },
        csrfToken,
      )
      .pipe(
        tap(({ user, csrf_token }) => {
          this.userState.set(user);
          this.csrfTokenState.set(csrf_token);
        }),
        map(({ user }) => user),
      );
  }

  currentUser(): Observable<AdminUser> {
    return this.api.get<SessionResponse>('/auth/me').pipe(
      tap(({ user, csrf_token }) => {
        this.userState.set(user);
        this.csrfTokenState.set(csrf_token);
      }),
      map(({ user }) => user),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.clearLocalSession();
        }

        return throwError(() => error);
      }),
    );
  }

  logout(): Observable<void> {
    return this.loadCsrfToken().pipe(
      switchMap((csrfToken) =>
        this.api.post<Record<string, never>, LogoutResponse>(
          '/auth/logout',
          {},
          csrfToken,
        ),
      ),
      tap(() => this.clearLocalSession()),
      map(() => undefined),
    );
  }

  clearLocalSession(): void {
    this.userState.set(null);
    this.csrfTokenState.set(null);
  }
}
