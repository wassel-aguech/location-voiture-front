export type AgencyStatus = 'ACTIVE' | 'SUSPENDED';

export interface Agency {
  id: number;
  ownerUserId: number;
  name: string;
  description: string | null;
  address: string | null;
  city: string;
  phone: string | null;
  email: string | null;
  logoUrl: string | null;
  status: AgencyStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyRequest {
  name: string;
  description: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  logoUrl: string;
}

export type AgencyNotificationType = 'RESERVATION_CREATED' | 'RESERVATION_CANCELLED' | 'SYSTEM';

export interface AgencyNotification {
  id: number;
  agencyId: number;
  title: string;
  message: string;
  type: AgencyNotificationType;
  read: boolean;
  createdAt: string;
}
