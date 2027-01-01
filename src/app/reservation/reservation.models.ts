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
  clientFirstName: string | null;
  clientLastName: string | null;
  clientAge: number | null;
  clientCin: string | null;
  clientPhone: string | null;
  driverEmail: string | null;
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
  cancellationReason: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReservationRequest {
  vehicleId: number;
  firstName: string;
  lastName: string;
  age: number;
  cin: string;
  phone: string;
  driverEmail: string;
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
