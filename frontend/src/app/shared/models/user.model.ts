import { UserRole } from './user-role.enum';
import { Permission } from './permission.enum';

export interface User {
  id: string;
  name: string;
  email: string;
  roles: UserRole[];
  permissions: Permission[];
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  expiresIn: number;
  permissions: Permission[];
}

/** Usuário na tela de admin (só admins recebem isso da API). */
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  roles: UserRole[];
}

export interface UserRoleAssignment {
  id: string;
  userId: string;
  role: UserRole;
}
