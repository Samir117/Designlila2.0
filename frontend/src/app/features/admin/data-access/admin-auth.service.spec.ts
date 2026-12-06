import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ApiService } from '../../../core/api/api.service';
import { AdminAuthService } from './admin-auth.service';

describe('AdminAuthService', () => {
  it('authenticates through the API using a CSRF token', async () => {
    const user = {
      id: 1,
      name: 'Admin',
      email: 'admin@example.com',
      roles: ['Admin'],
      permissions: [],
    };
    const api = {
      get: vi.fn().mockReturnValue(of({ token: 'csrf-token' })),
      post: vi.fn().mockReturnValue(of({ user, csrf_token: 'session-token' })),
    };

    TestBed.configureTestingModule({
      providers: [AdminAuthService, { provide: ApiService, useValue: api }, provideRouter([])],
    });

    const service = TestBed.inject(AdminAuthService);
    await expect(firstValueFrom(service.login('admin@example.com', 'secret'))).resolves.toEqual(
      user,
    );

    expect(api.get).toHaveBeenCalledWith('auth/csrf');
    expect(api.post).toHaveBeenCalledWith(
      'auth/login',
      { email: 'admin@example.com', password: 'secret' },
      'csrf-token',
    );
    expect(service.user()).toEqual(user);
  });

  it('allows the local dashboard preview URL without creating a test user', async () => {
    const originalUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const api = { get: vi.fn(), post: vi.fn() };
    window.history.replaceState(null, '', '/admin/dashboard?mockAdmin=1');

    try {
      TestBed.configureTestingModule({
        providers: [AdminAuthService, { provide: ApiService, useValue: api }, provideRouter([])],
      });

      const service = TestBed.inject(AdminAuthService);
      await expect(firstValueFrom(service.ensureUser())).resolves.toBe(true);
      expect(service.user()).toBeNull();
      expect(api.get).not.toHaveBeenCalled();
    } finally {
      window.history.replaceState(null, '', originalUrl || '/');
    }
  });
});
