import { UserRole } from '../auth/auth.models';

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
