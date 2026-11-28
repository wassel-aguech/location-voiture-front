import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { FavoriteService } from '../favorites/favorite.service';
import { AppNotification } from '../notifications/notification.models';
import { NotificationService } from '../notifications/notification.service';
import { DEFAULT_VEHICLE_IMAGE, Vehicle } from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';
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

  notifications: AppNotification[] = [];
  notificationsLoading = false;
  notificationError = '';

  favoriteVehicles: Vehicle[] = [];
  favoritesLoading = false;
  favoriteError = '';

  constructor(
    private readonly reservationService: ReservationService,
    private readonly notificationService: NotificationService,
    private readonly favoriteService: FavoriteService,
    private readonly vehicleService: VehicleService,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadReservations();
      this.loadNotifications();
      this.loadFavorites();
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

  get unreadNotifications(): number {
    return this.notifications.filter(notification => !notification.read).length;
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

  loadNotifications(): void {
    this.notificationsLoading = true;
    this.notificationError = '';
    this.notificationService.mine().subscribe({
      next: notifications => {
        this.notifications = notifications;
        this.notificationsLoading = false;
      },
      error: error => {
        this.notificationsLoading = false;
        this.notificationError = readErrorMessage(error, 'Impossible de charger vos notifications.');
      }
    });
  }

  loadFavorites(): void {
    this.favoritesLoading = true;
    this.favoriteError = '';
    forkJoin({
      favorites: this.favoriteService.list(),
      vehicles: this.vehicleService.search({})
    }).subscribe({
      next: ({ favorites, vehicles }) => {
        this.favoriteService.sync(favorites);
        const ids = new Set(favorites.map(favorite => favorite.vehicleId));
        this.favoriteVehicles = vehicles.filter(vehicle => ids.has(vehicle.id));
        this.favoritesLoading = false;
      },
      error: error => {
        this.favoritesLoading = false;
        this.favoriteError = readErrorMessage(error, 'Impossible de charger vos favoris.');
      }
    });
  }

  removeFavorite(vehicle: Vehicle): void {
    this.favoriteService.toggle(vehicle.id);
    this.favoriteVehicles = this.favoriteVehicles.filter(item => item.id !== vehicle.id);
  }

  vehicleImage(vehicle: Vehicle): string {
    return vehicle.imageUrl || DEFAULT_VEHICLE_IMAGE;
  }

  markNotificationRead(notification: AppNotification): void {
    if (notification.read) {
      return;
    }
    this.notificationService.markRead(notification.id).subscribe({
      next: updated => {
        this.notifications = this.notifications.map(item => item.id === updated.id ? updated : item);
      },
      error: error => {
        this.notificationError = readErrorMessage(error, 'Impossible de marquer cette notification.');
      }
    });
  }

  markAllNotificationsRead(): void {
    if (this.unreadNotifications === 0) {
      return;
    }
    this.notificationService.markAllRead().subscribe({
      next: () => {
        this.notifications = this.notifications.map(item => ({ ...item, read: true }));
      },
      error: error => {
        this.notificationError = readErrorMessage(error, 'Impossible de marquer les notifications.');
      }
    });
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

  formatDateTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  imageFor(reservation: Reservation): string {
    return reservation.vehicleImage || DEFAULT_VEHICLE_IMAGE;
  }

  logout(): void {
    this.favoriteService.clear();
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
