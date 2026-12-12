export interface RolAdministrativo {
  id: number;
  name: string;
  description: string | null;
}

export interface UsuarioAdministrativo {
  id: number;
  name: string;
  email: string;
  active: number;
  last_login: string | null;
  roles: string | null;
}

export interface UsuarioAdministrativoPayload {
  name: string;
  email: string;
  role_ids: number[];
  password?: string;
  active?: boolean;
}

