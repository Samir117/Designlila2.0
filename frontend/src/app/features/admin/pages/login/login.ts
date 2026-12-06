import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AppButton, AppInput } from '../../../../shared/components';
import { AdminAuthService } from '../../data-access/admin-auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppButton, AppInput],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class AdminLogin {
  private readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);

  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  get emailError(): string {
    const email = this.form.controls.email;

    if (!email.touched) {
      return '';
    }

    if (email.hasError('required')) {
      return 'Ingresa tu correo electrónico.';
    }

    return email.hasError('email') ? 'Ingresa un correo electrónico válido.' : '';
  }

  get passwordError(): string {
    const password = this.form.controls.password;
    return password.touched && password.hasError('required') ? 'Ingresa tu contraseña.' : '';
  }

  submit(): void {
    const emailControl = this.form.controls.email;
    const email = emailControl.value.trim();

    if (email !== emailControl.value) {
      emailControl.setValue(email);
    }

    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.auth.login(email, this.form.controls.password.value).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/admin/dashboard']);
      },
      error: () => {
        this.submitting.set(false);
        this.errorMessage.set(
          'No se pudo iniciar sesión. Verifica tu correo y contraseña e inténtalo de nuevo.',
        );
      },
    });
  }
}
