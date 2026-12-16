import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { AdminAuthService } from '../../../../core/auth/admin-auth.service';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';

@Component({
  selector: 'app-admin-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppErrorMessageComponent],
  templateUrl: './login-page.page.html',
  styleUrl: './login-page.page.scss',
})
export class AdminLoginPage implements OnInit {
  private readonly auth = inject(AdminAuthService);
  private readonly seoDocument = inject(SeoDocumentService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly csrfReady = signal(false);
  protected readonly isPreparing = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  ngOnInit(): void {
    this.seoDocument.setPageNoIndex();
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.setRouteNotice();
    this.auth
      .loadCsrfToken()
      .pipe(finalize(() => this.isPreparing.set(false)))
      .subscribe({
        next: () => this.csrfReady.set(true),
        error: (error: unknown) => this.formError.set(this.obtenerMensajeError(error)),
      });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.csrfReady() || this.isSubmitting()) {
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const { email, password } = this.form.getRawValue();
    this.auth
      .login(email.trim(), password)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl(this.returnUrl()),
        error: (error: unknown) => this.formError.set(this.obtenerMensajeError(error)),
      });
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  private returnUrl(): string {
    const requestedUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    return requestedUrl?.startsWith('/admin/')
      && !requestedUrl.startsWith('/admin/login')
      ? requestedUrl
      : '/admin/dashboard';
  }

  private setRouteNotice(): void {
    const reason = this.route.snapshot.queryParamMap.get('reason');
    if (reason === 'login-required') {
      this.notice.set('Inicia sesión para continuar al panel administrativo.');
    } else if (reason === 'auth-unavailable') {
      this.notice.set(
        'No se pudo verificar la sesión anterior. Intenta ingresar de nuevo.',
      );
    }
  }

  private obtenerMensajeError(error: unknown): string {
    return this.mensajeError.obtener(error, {
      conexion: 'No se pudo conectar con la API local. Verifica PHP y MySQL.',
      noAutorizado: 'El correo o la contraseña no son correctos.',
      sinPermiso: 'La validación de seguridad expiró. Recarga la página e inténtalo de nuevo.',
      servidor: 'La API devolvió un error. Comprueba que PHP y MariaDB estén activos.',
    });
  }
}
