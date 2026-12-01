import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Agency } from '../agency/agency.models';
import { AgencyService } from '../agency/agency.service';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
import { AgencyReviewService } from '../reviews/agency-review.service';
import { AgencyReview, ReviewSummary } from '../reviews/review.models';
import {
  CATEGORY_LABELS,
  DEFAULT_VEHICLE_IMAGE,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  Vehicle
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

@Component({
  selector: 'app-agency-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ImageFallbackDirective],
  templateUrl: './agency-detail.component.html',
  styleUrl: './agency-detail.component.css'
})
export class AgencyDetailComponent implements OnInit {
  readonly auth: AuthService;
  readonly stars = [1, 2, 3, 4, 5];
  readonly minDate = this.today();

  agency: Agency | null = null;
  vehicles: Vehicle[] = [];
  reviews: AgencyReview[] = [];
  summary: ReviewSummary = { averageRating: 0, reviewCount: 0 };
  myReview: AgencyReview | null = null;
  reviewForm = { rating: 5, comment: '' };
  startDate = '';
  endDate = '';
  loading = true;
  fleetLoading = false;
  errorMessage = '';
  availabilityError = '';
  reviewsLoading = false;
  reviewError = '';
  reviewSuccess = '';
  submittingReview = false;
  deletingReview = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly agencyService: AgencyService,
    private readonly agencyReviewService: AgencyReviewService,
    private readonly vehicleService: VehicleService,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id || Number.isNaN(id)) {
      this.loading = false;
      this.errorMessage = 'Agence introuvable.';
      return;
    }

    const params = this.route.snapshot.queryParamMap;
    this.prefillDates(params.get('startDate'), params.get('endDate'));

    this.load(id);
    this.loadVehicles(id);
    this.loadReviews(id);
    this.loadSummary(id);
  }

  get hasDateRange(): boolean {
    return !!this.startDate && !!this.endDate
      && this.startDate >= this.minDate
      && this.endDate > this.startDate;
  }

  get isClient(): boolean {
    return this.auth.currentUser()?.role === 'CLIENT';
  }

  get isSuspended(): boolean {
    return this.agency?.status === 'SUSPENDED';
  }

  get minPrice(): number | null {
    if (this.vehicles.length === 0) {
      return null;
    }
    return Math.min(...this.vehicles.map(vehicle => vehicle.dailyPrice));
  }

  dateParams(): Record<string, string> {
    if (!this.hasDateRange) {
      return {};
    }
    return { startDate: this.startDate, endDate: this.endDate };
  }

  applyDates(): void {
    const error = this.dateRangeError();
    if (error) {
      this.availabilityError = error;
      return;
    }
    this.availabilityError = '';
    this.syncQueryParams();
    this.loadVehicles();
  }

  resetDates(): void {
    this.startDate = '';
    this.endDate = '';
    this.availabilityError = '';
    this.syncQueryParams();
    this.loadVehicles();
  }

  categoryLabel(vehicle: Vehicle): string {
    return CATEGORY_LABELS[vehicle.category] ?? vehicle.category;
  }

  transmissionLabel(vehicle: Vehicle): string {
    return TRANSMISSION_LABELS[vehicle.transmission] ?? vehicle.transmission;
  }

  fuelLabel(vehicle: Vehicle): string {
    return FUEL_LABELS[vehicle.fuel] ?? vehicle.fuel;
  }

  imageFor(vehicle: Vehicle): string {
    return vehicle.imageUrl || DEFAULT_VEHICLE_IMAGE;
  }

  initials(name: string): string {
    const initials = name.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join('');
    return initials || 'D';
  }

  memberSince(): string {
    if (!this.agency) {
      return '';
    }
    const date = new Date(this.agency.createdAt);
    if (Number.isNaN(date.getTime())) {
      return this.agency.createdAt;
    }
    return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  }

  submitReview(): void {
    if (!this.agency || !this.isClient || this.submittingReview) {
      return;
    }

    this.submittingReview = true;
    this.reviewError = '';
    this.reviewSuccess = '';

    const request = {
      rating: this.reviewForm.rating,
      comment: this.reviewForm.comment.trim()
    };
    const wasUpdate = this.myReview !== null;
    const request$ = wasUpdate
      ? this.agencyReviewService.updateMine(this.agency.id, request)
      : this.agencyReviewService.create(this.agency.id, request);

    request$.subscribe({
      next: review => {
        this.submittingReview = false;
        this.myReview = review;
        this.reviewForm = { rating: review.rating, comment: review.comment ?? '' };
        this.reviewSuccess = wasUpdate
          ? 'Votre avis a bien été mis à jour.'
          : 'Merci, votre avis a été publié.';
        this.loadReviews(this.agency!.id);
        this.loadSummary(this.agency!.id);
      },
      error: error => {
        this.submittingReview = false;
        this.reviewError = readErrorMessage(error, 'Impossible d’enregistrer votre avis.');
      }
    });
  }

  deleteReview(): void {
    if (!this.agency || !this.myReview || this.deletingReview) {
      return;
    }
    if (!window.confirm('Supprimer définitivement votre avis ?')) {
      return;
    }

    this.deletingReview = true;
    this.reviewError = '';
    this.reviewSuccess = '';
    this.agencyReviewService.deleteMine(this.agency.id).subscribe({
      next: () => {
        this.deletingReview = false;
        this.myReview = null;
        this.reviewForm = { rating: 5, comment: '' };
        this.reviewSuccess = 'Votre avis a été supprimé.';
        this.loadReviews(this.agency!.id);
        this.loadSummary(this.agency!.id);
      },
      error: error => {
        this.deletingReview = false;
        this.reviewError = readErrorMessage(error, 'Impossible de supprimer votre avis.');
      }
    });
  }

  ratingText(rating: number): string {
    return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  dashboardLink(): string {
    const role = this.auth.currentUser()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    return '/';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }

  private loadReviews(agencyId: number): void {
    this.reviewsLoading = true;
    this.agencyReviewService.list(agencyId).subscribe({
      next: reviews => {
        this.reviews = reviews;
        this.reviewsLoading = false;
        const mine = this.auth.currentUser()
          ? reviews.find(review => review.userId === this.auth.currentUser()?.userId)
          : undefined;
        if (mine && !this.myReview) {
          this.myReview = mine;
          this.reviewForm = { rating: mine.rating, comment: mine.comment ?? '' };
        }
      },
      error: error => {
        this.reviewsLoading = false;
        this.reviewError = readErrorMessage(error, 'Impossible de charger les avis.');
      }
    });
  }

  private loadSummary(agencyId: number): void {
    this.agencyReviewService.summary(agencyId).subscribe({
      next: summary => this.summary = summary,
      error: () => {
      }
    });
  }

  private load(id: number): void {
    this.loading = true;
    this.errorMessage = '';

    this.agencyService.get(id).subscribe({
      next: agency => {
        this.agency = agency;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Cette agence est introuvable.');
      }
    });
  }

  private loadVehicles(id = this.agency?.id): void {
    if (!id) {
      return;
    }
    this.fleetLoading = true;
    this.vehicleService.search({
      agencyId: id,
      startDate: this.hasDateRange ? this.startDate : undefined,
      endDate: this.hasDateRange ? this.endDate : undefined
    }).subscribe({
      next: vehicles => {
        this.vehicles = vehicles;
        this.fleetLoading = false;
      },
      error: error => {
        this.vehicles = [];
        this.fleetLoading = false;
        this.availabilityError = readErrorMessage(
          error, 'Impossible de charger les véhicules de cette agence.');
      }
    });
  }

  private prefillDates(startDate: string | null, endDate: string | null): void {
    if (!startDate || !endDate) {
      return;
    }
    if (startDate < this.minDate || endDate <= startDate) {
      return;
    }
    this.startDate = startDate;
    this.endDate = endDate;
  }

  private dateRangeError(): string {
    if (!this.startDate && !this.endDate) {
      return '';
    }
    if (!this.startDate || !this.endDate) {
      return 'Choisissez une date de départ et une date de retour pour vérifier la disponibilité.';
    }
    if (this.startDate < this.minDate) {
      return 'La date de départ ne peut pas être dans le passé.';
    }
    if (this.endDate <= this.startDate) {
      return 'La date de retour doit être postérieure à la date de départ.';
    }
    return '';
  }

  private syncQueryParams(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        startDate: this.hasDateRange ? this.startDate : null,
        endDate: this.hasDateRange ? this.endDate : null
      },
      replaceUrl: true
    });
  }

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }
}
