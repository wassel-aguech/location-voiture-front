import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
import { FavoriteService } from '../favorites/favorite.service';
import { ReviewSummary, VehicleReview } from '../reviews/review.models';
import { ReviewService } from '../reviews/review.service';
import {
  CATEGORY_LABELS,
  DEFAULT_VEHICLE_IMAGE,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  Vehicle
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

type AvailabilityStatus = 'idle' | 'checking' | 'available' | 'unavailable' | 'error';

@Component({
  selector: 'app-vehicle-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ImageFallbackDirective],
  templateUrl: './vehicle-detail.component.html',
  styleUrl: './vehicle-detail.component.css'
})
export class VehicleDetailComponent implements OnInit {
  readonly auth: AuthService;
  readonly favoriteService: FavoriteService;
  readonly stars = [1, 2, 3, 4, 5];
  readonly minDate = this.today();

  vehicle: Vehicle | null = null;
  reviews: VehicleReview[] = [];
  summary: ReviewSummary = { averageRating: 0, reviewCount: 0 };
  myReview: VehicleReview | null = null;
  reviewForm = { rating: 5, comment: '' };
  startDate = '';
  endDate = '';

  vehicleId: number | null = null;
  loading = true;
  errorMessage = '';
  reviewsLoading = false;
  reviewError = '';
  reviewSuccess = '';
  submittingReview = false;
  deletingReview = false;
  availabilityStatus: AvailabilityStatus = 'idle';
  availabilityMessage = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly vehicleService: VehicleService,
    private readonly reviewService: ReviewService,
    favoriteService: FavoriteService,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
    this.favoriteService = favoriteService;
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id || Number.isNaN(id)) {
      this.loading = false;
      this.errorMessage = 'Véhicule introuvable.';
      return;
    }

    this.vehicleId = id;
    const params = this.route.snapshot.queryParamMap;
    this.prefillDates(params.get('startDate'), params.get('endDate'));
    this.favoriteService.load();
    this.loadVehicle(id);
    this.loadReviews(id);
    this.loadSummary(id);
  }

  get hasDateRange(): boolean {
    return !!this.startDate && !!this.endDate
      && this.startDate >= this.minDate
      && this.endDate > this.startDate;
  }

  get reservationParams(): Record<string, string | number> {
    return { vehicleId: this.vehicleId ?? '', ...this.dateParams() };
  }

  get isBookable(): boolean {
    return this.vehicle?.status === 'AVAILABLE' && this.availabilityStatus !== 'unavailable';
  }

  get alternativeParams(): Record<string, string> {
    const params: Record<string, string> = {};
    if (this.vehicle?.city) {
      params['city'] = this.vehicle.city;
    }
    if (this.hasDateRange) {
      params['startDate'] = this.startDate;
      params['endDate'] = this.endDate;
    }
    return params;
  }

  dateParams(): Record<string, string> {
    if (!this.hasDateRange) {
      return {};
    }
    return { startDate: this.startDate, endDate: this.endDate };
  }

  get isClient(): boolean {
    return this.auth.currentUser()?.role === 'CLIENT';
  }

  get isFavorite(): boolean {
    return this.vehicle ? this.favoriteService.isFavorite(this.vehicle.id) : false;
  }

  toggleFavorite(): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/connexion']);
      return;
    }
    if (this.vehicle) {
      this.favoriteService.toggle(this.vehicle.id);
    }
  }

  onDatesChange(): void {
    this.availabilityStatus = 'idle';
    this.availabilityMessage = '';
  }

  checkAvailability(): void {
    if (!this.vehicle || !this.hasDateRange || this.availabilityStatus === 'checking') {
      return;
    }

    if (this.vehicle.status !== 'AVAILABLE') {
      this.availabilityStatus = 'unavailable';
      this.availabilityMessage = 'Ce véhicule n’est pas proposé à la réservation pour le moment.';
      return;
    }

    const vehicleId = this.vehicle.id;
    this.availabilityStatus = 'checking';
    this.availabilityMessage = '';

    this.vehicleService.search({
      agencyId: this.vehicle.agencyId,
      startDate: this.startDate,
      endDate: this.endDate
    }).subscribe({
      next: vehicles => {
        const available = vehicles.some(vehicle => vehicle.id === vehicleId);
        this.availabilityStatus = available ? 'available' : 'unavailable';
        this.availabilityMessage = available
          ? `Ce véhicule est libre du ${this.formatDate(this.startDate)} au ${this.formatDate(this.endDate)}.`
          : `Ce véhicule est déjà réservé du ${this.formatDate(this.startDate)} au ${this.formatDate(this.endDate)}.`;
        this.syncDatesInUrl();
      },
      error: error => {
        this.availabilityStatus = 'error';
        this.availabilityMessage = readErrorMessage(
          error,
          'Impossible de vérifier la disponibilité pour le moment.'
        );
      }
    });
  }

  submitReview(): void {
    if (!this.vehicleId || !this.isClient || this.submittingReview) {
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
      ? this.reviewService.updateMine(this.vehicleId, request)
      : this.reviewService.create(this.vehicleId, request);

    request$.subscribe({
      next: review => {
        this.submittingReview = false;
        this.myReview = review;
        this.reviewForm = { rating: review.rating, comment: review.comment ?? '' };
        this.reviewSuccess = wasUpdate
          ? 'Votre avis a bien été mis à jour.'
          : 'Merci, votre avis a été publié.';
        this.loadReviews(this.vehicleId as number);
        this.loadSummary(this.vehicleId as number);
      },
      error: error => {
        this.submittingReview = false;
        this.reviewError = readErrorMessage(error, 'Impossible d’enregistrer votre avis.');
      }
    });
  }

  deleteReview(): void {
    if (!this.vehicleId || !this.myReview || this.deletingReview) {
      return;
    }
    if (!window.confirm('Supprimer définitivement votre avis ?')) {
      return;
    }

    this.deletingReview = true;
    this.reviewError = '';
    this.reviewSuccess = '';
    this.reviewService.deleteMine(this.vehicleId).subscribe({
      next: () => {
        this.deletingReview = false;
        this.myReview = null;
        this.reviewForm = { rating: 5, comment: '' };
        this.reviewSuccess = 'Votre avis a été supprimé.';
        this.loadReviews(this.vehicleId as number);
        this.loadSummary(this.vehicleId as number);
      },
      error: error => {
        this.deletingReview = false;
        this.reviewError = readErrorMessage(error, 'Impossible de supprimer votre avis.');
      }
    });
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
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    if (role === 'ADMIN') return '/admin';
    return '/connexion';
  }

  logout(): void {
    this.favoriteService.clear();
    this.auth.logout();
    this.router.navigate(['/']);
  }

  private loadVehicle(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.vehicleService.get(id).subscribe({
      next: vehicle => {
        this.vehicle = vehicle;
        this.loading = false;
        if (this.hasDateRange) {
          this.checkAvailability();
        }
      },
      error: error => {
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Ce véhicule est introuvable.');
      }
    });
  }

  private loadReviews(vehicleId: number): void {
    this.reviewsLoading = true;
    this.reviewService.list(vehicleId).subscribe({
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

  private loadSummary(vehicleId: number): void {
    this.reviewService.summary(vehicleId).subscribe({
      next: summary => this.summary = summary,
      error: () => {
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

  private syncDatesInUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { startDate: this.startDate, endDate: this.endDate },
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
