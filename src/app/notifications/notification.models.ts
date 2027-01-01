export type NotificationType =
  | 'RESERVATION_CREATED'
  | 'RESERVATION_CONFIRMED'
  | 'RESERVATION_REJECTED'
  | 'RESERVATION_CANCELLED'
  | 'RESERVATION_COMPLETED'
  | 'AGENCY_APPROVED'
  | 'AGENCY_SUSPENDED'
  | 'MAINTENANCE_REMINDER'
  | 'SYSTEM';

export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface UnreadCount {
  count: number;
}
