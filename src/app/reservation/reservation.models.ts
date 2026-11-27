export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

export interface Reservation {
  id: number;
  reference: string;
  clientUserId: number;
  clientName: string;
  clientEmail: string;
  agencyId: number;
  agencyName: string;
  vehicleId: number;
  vehicleLabel: string;
  vehicleImage: string | null;
  pickupCity: string;
  startDate: string;
  endDate: string;
  days: number;
  dailyPrice: number;
  totalPrice: number;
  status: ReservationStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReservationRequest {
  vehicleId: number;
  startDate: string;
  endDate: string;
  pickupCity: string;
  notes: string;
}

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  REJECTED: 'Refusée',
  ONGOING: 'En cours',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée'
};
