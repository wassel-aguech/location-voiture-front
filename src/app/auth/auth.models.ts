export type UserRole = 'CLIENT' | 'AGENCY' | 'ADMIN';

export interface AuthUser {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse extends AuthUser {
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: 'CLIENT' | 'AGENCY';
}
