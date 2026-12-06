import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { AdminAuthService } from '../../data-access/admin-auth.service';
import { AdminLogin } from './login';

describe('AdminLogin', () => {
  let fixture: ComponentFixture<AdminLogin>;
  let login: Mock<AdminAuthService['login']>;
  let navigate: Mock<Router['navigate']>;

  beforeEach(async () => {
    login = vi.fn<AdminAuthService['login']>();

    await TestBed.configureTestingModule({
      imports: [AdminLogin],
      providers: [{ provide: AdminAuthService, useValue: { login } }, provideRouter([])],
    }).compileComponents();
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(AdminLogin);
    fixture.detectChanges();
  });

  it('authenticates and navigates to the protected dashboard', () => {
    login.mockReturnValue(
      of({
        id: 1,
        name: 'Admin',
        email: 'admin@example.com',
        roles: ['Admin'],
        permissions: [],
      }),
    );
    fixture.componentInstance.form.setValue({
      email: ' admin@example.com ',
      password: 'secret',
    });

    fixture.componentInstance.submit();

    expect(login).toHaveBeenCalledTimes(1);
    expect(login).toHaveBeenCalledWith('admin@example.com', 'secret');
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/admin/dashboard']);
  });

  it('shows a helpful error when authentication fails', () => {
    login.mockReturnValue(throwError(() => new Error('Unauthorized')));
    fixture.componentInstance.form.setValue({
      email: 'admin@example.com',
      password: 'wrong-password',
    });

    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No se pudo iniciar sesión. Verifica tu correo y contraseña e inténtalo de nuevo.',
    );
  });

  it('does not call the auth service when the form is invalid', () => {
    fixture.componentInstance.submit();

    expect(login).not.toHaveBeenCalled();
  });
});
