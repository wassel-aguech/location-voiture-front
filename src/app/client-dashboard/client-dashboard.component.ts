import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { DEFAULT_VEHICLE_IMAGE } from '../vehicle/vehicle.models';
import { RESERVATION_STATUS_LABELS, Reservation, ReservationStatus } from '../reservation/reservation.models';
import { ReservationService } from '../reservation/reservation.service';

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './client-dashboard.component.html',
  styleUrl: './client-dashboard.component.css'
})
export class ClientDashboardComponent implements OnInit {
  readonly auth: AuthService;
  reservations: Reservation[] = [];
  loading = false;
  errorMessage = '';
  cancellingId: number | null = null;

  constructor(
    private readonly reservationService: ReservationService,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadReservations();
    }
  }

  get pendingCount(): number {
    return this.reservations.filter(reservation => reservation.status === 'PENDING').length;
  }

  get activeCount(): number {
    return this.reservations.filter(reservation =>
      reservation.status === 'CONFIRMED' || reservation.status === 'ONGOING').length;
  }

  get completedCount(): number {
    return this.reservations.filter(reservation => reservation.status === 'COMPLETED').length;
  }

  loadReservations(): void {
    this.loading = true;
    this.errorMessage = '';
    this.reservationService.mine().subscribe({
      next: reservations => {
        this.reservations = reservations;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Impossible de charger vos réservations.');
      }
    });
  }

  cancel(reservation: Reservation): void {
    if (this.cancellingId !== null) {
      return;
    }
    if (!window.confirm(`Annuler la réservation ${reservation.reference} ?`)) {
      return;
    }

    this.cancellingId = reservation.id;
    this.errorMessage = '';
    this.reservationService.cancel(reservation.id).subscribe({
      next: updated => {
        this.reservations = this.reservations.map(item => item.id === updated.id ? updated : item);
        this.cancellingId = null;
      },
      error: error => {
        this.cancellingId = null;
        this.errorMessage = readErrorMessage(error, 'Impossible d’annuler cette réservation.');
      }
    });
  }

  canCancel(reservation: Reservation): boolean {
    return reservation.status === 'PENDING' || reservation.status === 'CONFIRMED';
  }

  statusLabel(status: ReservationStatus): string {
    return RESERVATION_STATUS_LABELS[status];
  }

  statusClass(status: ReservationStatus): string {
    return `status status--${status.toLowerCase()}`;
  }

  formatDate(value: string): string {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  imageFor(reservation: Reservation): string {
    return reservation.vehicleImage || DEFAULT_VEHICLE_IMAGE;
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
