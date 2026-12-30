import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AdminAuthService } from './admin-auth.service';
import { AdminUser } from './admin-user.model';

describe('AdminAuthService', () => {
  let auth: AdminAuthService;
  let http: HttpTestingController;

  const user: AdminUser = {
    id: 1,
    name: 'Test Admin',
    email: 'test@example.invalid',
    roles: ['Administrador'],
    permissions: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AdminAuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    auth = TestBed.inject(AdminAuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads CSRF before login and sends it in the request header', () => {
    let loggedInUser: AdminUser | undefined;

    auth.loadCsrfToken().subscribe((token) => {
      auth.login('test@example.invalid', 'test-password').subscribe((result) => {
        loggedInUser = result;
      });
      expect(token).toBe('csrf-token');
    });

    http.expectOne((request) => request.url.endsWith('/api/v1/auth/csrf')).flush({
      success: true,
      data: { token: 'csrf-token' },
    });

    const loginRequest = http.expectOne((request) => request.url.endsWith('/api/v1/auth/login'));
    expect(loginRequest.request.method).toBe('POST');
    expect(loginRequest.request.withCredentials).toBe(true);
    expect(loginRequest.request.headers.get('X-CSRF-Token')).toBe('csrf-token');
    loginRequest.flush({
      success: true,
      data: { user, csrf_token: 'rotated-csrf-token' },
    });

    expect(loggedInUser).toEqual(user);
    expect(auth.user()).toEqual(user);
  });

  it('verifies the active session with the backend', () => {
    let currentUser: AdminUser | undefined;

    auth.currentUser().subscribe((result) => {
      currentUser = result;
    });

    const request = http.expectOne((request) => request.url.endsWith('/api/v1/auth/me'));
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      success: true,
      data: { user, csrf_token: 'csrf-token' },
    });

    expect(currentUser).toEqual(user);
    expect(auth.user()).toEqual(user);
  });
});
