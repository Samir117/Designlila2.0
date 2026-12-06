export interface AdminUser {
  id: number;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface AuthResponse {
  user: AdminUser;
  csrf_token: string;
}

export interface CsrfResponse {
  token: string;
}
