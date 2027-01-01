import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Agency, AgencyStatus } from '../agency/agency.models';
import { AgencyService } from '../agency/agency.service';
import { UserRole } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { UserProfile } from '../profile/profile.models';
import { RESERVATION_STATUS_LABELS, Reservation, ReservationStatus } from '../reservation/reservation.models';
import { ReservationService } from '../reservation/reservation.service';
import { AdminAgencyReview, AdminReview } from '../reviews/review.models';
import { AgencyReviewService } from '../reviews/agency-review.service';
import { ReviewService } from '../reviews/review.service';
import { UserService } from '../users/user.service';
import { VEHICLE_STATUS_LABELS, Vehicle } from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

type AdminTab = 'users' | 'agencies' | 'reservations' | 'maintenance' | 'reviews';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  readonly auth: AuthService;
  readonly roles: UserRole[] = ['CLIENT', 'AGENCY', 'ADMIN'];
  readonly reservationStatuses = Object.keys(RESERVATION_STATUS_LABELS) as ReservationStatus[];
  readonly reservationStatusLabels = RESERVATION_STATUS_LABELS;
  readonly vehicleStatusLabels = VEHICLE_STATUS_LABELS;

  activeTab: AdminTab = 'users';
  loading = true;
  errorMessage = '';
  actionError = '';
  actionSuccess = '';

  users: UserProfile[] = [];
  agencies: Agency[] = [];
  vehicles: Vehicle[] = [];
  reservations: Reservation[] = [];
  reviews: AdminReview[] = [];
  agencyReviews: AdminAgencyReview[] = [];

  userSearch = '';
  reservationFilter: ReservationStatus | 'ALL' = 'ALL';
  roleDrafts: Record<number, UserRole> = {};
  savingUserId: number | null = null;
  savingAgencyId: number | null = null;
  deletingReviewId: number | null = null;
  deletingAgencyReviewId: number | null = null;

  constructor(
    private readonly userService: UserService,
    private readonly agencyService: AgencyService,
    private readonly vehicleService: VehicleService,
    private readonly reservationService: ReservationService,
    private readonly reviewService: ReviewService,
    private readonly agencyReviewService: AgencyReviewService,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadAll();
    }
  }

  get filteredUsers(): UserProfile[] {
    const term = this.userSearch.trim().toLowerCase();
    if (!term) {
      return this.users;
    }
    return this.users.filter(user =>
      user.fullName.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      (user.phone ?? '').toLowerCase().includes(term)
    );
  }

  get filteredReservations(): Reservation[] {
    if (this.reservationFilter === 'ALL') {
      return this.reservations;
    }
    return this.reservations.filter(reservation => reservation.status === this.reservationFilter);
  }

  get clientCount(): number {
    return this.users.filter(user => user.role === 'CLIENT').length;
  }

  get agencyOwnerCount(): number {
    return this.users.filter(user => user.role === 'AGENCY').length;
  }

  get adminCount(): number {
    return this.users.filter(user => user.role === 'ADMIN').length;
  }

  get activeAgencies(): number {
    return this.agencies.filter(agency => agency.status === 'ACTIVE').length;
  }

  get suspendedAgencies(): number {
    return this.agencies.filter(agency => agency.status === 'SUSPENDED').length;
  }

  get availableVehicles(): number {
    return this.vehicles.filter(vehicle => vehicle.status === 'AVAILABLE').length;
  }

  get rentedVehicles(): number {
    return this.vehicles.filter(vehicle => vehicle.status === 'RENTED').length;
  }

  get pendingReservations(): number {
    return this.reservations.filter(reservation => reservation.status === 'PENDING').length;
  }

  get confirmedReservations(): number {
    return this.reservations.filter(reservation => reservation.status === 'CONFIRMED').length;
  }

  get maintenanceAlertCount(): number {
    return this.vehicles.reduce((count, vehicle) => count + [
      vehicle.nextOilChangeDate,
      vehicle.nextRevisionDate,
      vehicle.insuranceExpiryDate,
      vehicle.technicalInspectionDate
    ].filter(date => {
      if (!date) {
        return false;
      }
      const due = new Date(`${date}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return (due.getTime() - today.getTime()) / 86_400_000 <= 10;
    }).length, 0);
  }

  maintenanceStatus(date: string | null): string {
    if (!date) {
      return 'Non renseignée';
    }
    const due = new Date(`${date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.ceil((due.getTime() - today.getTime()) / 86_400_000);
    if (days < 0) {
      return `En retard de ${Math.abs(days)} j`;
    }
    if (days === 0) {
      return 'Aujourd’hui';
    }
    return days <= 10 ? `Dans ${days} j` : 'Planifiée';
  }

  maintenanceStatusClass(date: string | null): string {
    if (!date) {
      return 'maintenance-status maintenance-status--empty';
    }
    const due = new Date(`${date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.ceil((due.getTime() - today.getTime()) / 86_400_000);
    if (days <= 0) {
      return 'maintenance-status maintenance-status--urgent';
    }
    if (days <= 10) {
      return 'maintenance-status maintenance-status--soon';
    }
    return 'maintenance-status maintenance-status--planned';
  }

  get averageRating(): number {
    if (this.reviews.length === 0) {
      return 0;
    }
    const total = this.reviews.reduce((sum, review) => sum + review.rating, 0);
    return Math.round((total / this.reviews.length) * 10) / 10;
  }

  get averageAgencyRating(): number {
    if (this.agencyReviews.length === 0) {
      return 0;
    }
    const total = this.agencyReviews.reduce((sum, review) => sum + review.rating, 0);
    return Math.round((total / this.agencyReviews.length) * 10) / 10;
  }

  get totalReviews(): number {
    return this.reviews.length + this.agencyReviews.length;
  }

  setTab(tab: AdminTab): void {
    this.activeTab = tab;
    this.clearAction();
  }

  loadAll(): void {
    this.loading = true;
    this.errorMessage = '';
    this.clearAction();

    forkJoin({
      users: this.userService.list(),
      agencies: this.agencyService.adminList(),
      vehicles: this.vehicleService.adminList(),
      reservations: this.reservationService.adminAll(),
      reviews: this.reviewService.adminList(),
      agencyReviews: this.agencyReviewService.adminList()
    }).subscribe({
      next: data => {
        this.users = data.users;
        this.agencies = data.agencies;
        this.vehicles = data.vehicles;
        this.reservations = data.reservations;
        this.reviews = data.reviews;
        this.agencyReviews = data.agencyReviews;
        this.roleDrafts = data.users.reduce<Record<number, UserRole>>((drafts, user) => {
          drafts[user.id] = user.role;
          return drafts;
        }, {});
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Impossible de charger les données de la plateforme.');
      }
    });
  }

  updateRole(user: UserProfile): void {
    const role = this.roleDrafts[user.id];
    if (!role || role === user.role || this.savingUserId !== null) {
      return;
    }

    this.clearAction();
    this.savingUserId = user.id;
    this.userService.updateRole(user.id, role).subscribe({
      next: updated => {
        this.savingUserId = null;
        this.users = this.users.map(item => item.id === updated.id ? updated : item);
        this.roleDrafts[user.id] = updated.role;
        this.actionSuccess = `Le rôle de ${updated.fullName} est maintenant ${this.roleLabel(updated.role)}.`;
      },
      error: error => {
        this.savingUserId = null;
        this.roleDrafts[user.id] = user.role;
        this.actionError = readErrorMessage(error, 'Impossible de modifier ce rôle.');
      }
    });
  }

  toggleAgencyStatus(agency: Agency): void {
    if (this.savingAgencyId !== null) {
      return;
    }

    const status: AgencyStatus = agency.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    this.clearAction();
    this.savingAgencyId = agency.id;
    this.agencyService.updateStatus(agency.id, status).subscribe({
      next: updated => {
        this.savingAgencyId = null;
        this.agencies = this.agencies.map(item => item.id === updated.id ? updated : item);
        this.actionSuccess = status === 'ACTIVE'
          ? `L'agence ${updated.name} est de nouveau active.`
          : `L'agence ${updated.name} a été suspendue.`;
      },
      error: error => {
        this.savingAgencyId = null;
        this.actionError = readErrorMessage(error, 'Impossible de modifier le statut de cette agence.');
      }
    });
  }

  deleteReview(review: AdminReview): void {
    if (this.deletingReviewId !== null) {
      return;
    }
    if (!window.confirm(`Supprimer l'avis de ${review.userName} sur ${review.vehicleLabel} ?`)) {
      return;
    }

    this.clearAction();
    this.deletingReviewId = review.id;
    this.reviewService.adminDelete(review.id).subscribe({
      next: () => {
        this.deletingReviewId = null;
        this.reviews = this.reviews.filter(item => item.id !== review.id);
        this.actionSuccess = 'L’avis a été supprimé.';
      },
      error: error => {
        this.deletingReviewId = null;
        this.actionError = readErrorMessage(error, 'Impossible de supprimer cet avis.');
      }
    });
  }

  deleteAgencyReview(review: AdminAgencyReview): void {
    if (this.deletingAgencyReviewId !== null) {
      return;
    }
    if (!window.confirm(`Supprimer l'avis de ${review.userName} sur ${review.agencyName} ?`)) {
      return;
    }

    this.clearAction();
    this.deletingAgencyReviewId = review.id;
    this.agencyReviewService.adminDelete(review.id).subscribe({
      next: () => {
        this.deletingAgencyReviewId = null;
        this.agencyReviews = this.agencyReviews.filter(item => item.id !== review.id);
        this.actionSuccess = 'L’avis sur l’agence a été supprimé.';
      },
      error: error => {
        this.deletingAgencyReviewId = null;
        this.actionError = readErrorMessage(error, 'Impossible de supprimer cet avis.');
      }
    });
  }

  roleLabel(role: UserRole): string {
    if (role === 'ADMIN') return 'Administrateur';
    if (role === 'AGENCY') return 'Agence';
    return 'Client';
  }

  agencyStatusLabel(status: AgencyStatus): string {
    return status === 'ACTIVE' ? 'Active' : 'Suspendue';
  }

  reservationStatusLabel(status: ReservationStatus): string {
    return this.reservationStatusLabels[status];
  }

  vehicleStatusLabel(vehicle: Vehicle): string {
    return this.vehicleStatusLabels[vehicle.status] ?? vehicle.status;
  }

  ratingText(rating: number): string {
    return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatMoney(value: number): string {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value)} DT`;
  }

  initials(user: UserProfile): string {
    const initials = user.fullName.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join('');
    return initials || 'D';
  }

  isSelf(user: UserProfile): boolean {
    return this.auth.currentUser()?.userId === user.id;
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }

  private clearAction(): void {
    this.actionError = '';
    this.actionSuccess = '';
  }
}
