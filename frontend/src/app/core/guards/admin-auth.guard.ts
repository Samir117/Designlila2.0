import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AdminAuthService } from '../auth/admin-auth.service';

export const adminAuthGuard: CanActivateChildFn = (_route, state) => {
  const auth = inject(AdminAuthService);
  const router = inject(Router);

  return auth.currentUser().pipe(
    map(() => true),
    catchError((error: unknown) => {
      const reason =
        error instanceof HttpErrorResponse && error.status === 401
          ? 'login-required'
          : 'auth-unavailable';

      return of(
        router.createUrlTree(['/admin/login'], {
          queryParams: { returnUrl: state.url, reason },
        }),
      );
    }),
  );
};
