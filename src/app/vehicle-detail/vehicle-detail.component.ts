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
  BusyRange,
  Vehicle
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

type AvailabilityStatus = 'idle' | 'checking' | 'available' | 'unavailable' | 'error';

interface CalendarDay {
  date: string;
  day: number;
  isPast: boolean;
  isBusy: boolean;
  isStart: boolean;
  isEnd: boolean;
  isInRange: boolean;
  isToday: boolean;
}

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
  readonly weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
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
  calendarOpen = false;
  calendarMonth = this.monthStart(new Date());
  calendarLoading = false;
  calendarError = '';
  busyRanges: BusyRange[] = [];

  private readonly calendarCache = new Map<string, BusyRange[]>();
  private readonly maxCalendarMonths = 12;
  private calendarRequestKey = '';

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

  get calendarDays(): CalendarDay[] {
    const year = this.calendarMonth.getFullYear();
    const month = this.calendarMonth.getMonth();
    const leading = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = this.today();
    const days: CalendarDay[] = [];

    for (let index = 0; index < leading; index++) {
      days.push(this.emptyCalendarDay());
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const date = this.toIsoDate(new Date(year, month, day));
      days.push({
        date,
        day,
        isPast: date < this.minDate,
        isBusy: this.isBusy(date),
        isStart: date === this.startDate,
        isEnd: date === this.endDate,
        isInRange: !!this.startDate && !!this.endDate && date > this.startDate && date < this.endDate,
        isToday: date === today
      });
    }
    return days;
  }

  get calendarTitle(): string {
    const label = this.calendarMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  get calendarHint(): string {
    if (this.startDate && this.endDate) {
      return `Du ${this.formatDate(this.startDate)} au ${this.formatDate(this.endDate)}.`;
    }
    if (this.startDate) {
      return `Départ le ${this.formatDate(this.startDate)}. Choisissez la date de retour.`;
    }
    return 'Cliquez sur une date de départ, puis sur la date de retour.';
  }

  get canGoPrevious(): boolean {
    return this.monthKey(this.calendarMonth) > this.monthKey(this.currentMonth());
  }

  get canGoNext(): boolean {
    return this.monthKey(this.calendarMonth) < this.monthKey(this.maxCalendarMonth());
  }

  get rentalDays(): number {
    if (!this.hasDateRange) {
      return 0;
    }
    const start = Date.parse(`${this.startDate}T00:00:00`);
    const end = Date.parse(`${this.endDate}T00:00:00`);
    if (Number.isNaN(start) || Number.isNaN(end)) {
      return 0;
    }
    return Math.max(0, Math.round((end - start) / 86_400_000));
  }

  get estimatedTotal(): number {
    return this.vehicle ? this.rentalDays * this.vehicle.dailyPrice : 0;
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

  toggleCalendar(): void {
    this.calendarOpen = !this.calendarOpen;
    if (this.calendarOpen && !this.calendarCache.has(this.monthKey(this.calendarMonth))) {
      this.loadCalendar(this.calendarMonth);
    }
  }

  previousMonth(): void {
    const month = new Date(this.calendarMonth.getFullYear(), this.calendarMonth.getMonth() - 1, 1);
    if (this.monthKey(month) < this.monthKey(this.currentMonth())) {
      return;
    }
    this.setCalendarMonth(month);
  }

  nextMonth(): void {
    const month = new Date(this.calendarMonth.getFullYear(), this.calendarMonth.getMonth() + 1, 1);
    if (this.monthKey(month) > this.monthKey(this.maxCalendarMonth())) {
      return;
    }
    this.setCalendarMonth(month);
  }

  selectCalendarDay(day: CalendarDay): void {
    if (!day.date || day.isPast || day.isBusy) {
      return;
    }

    if (!this.startDate || (this.startDate && this.endDate) || day.date <= this.startDate) {
      this.startDate = day.date;
      this.endDate = '';
      this.onDatesChange();
      return;
    }

    this.endDate = day.date;
    this.onDatesChange();
    this.checkAvailability();
  }

  retryCalendar(): void {
    this.calendarCache.delete(this.monthKey(this.calendarMonth));
    this.loadCalendar(this.calendarMonth);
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
        this.initializeCalendar();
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

  private initializeCalendar(): void {
    const preferred = this.startDate ? this.monthFromIso(this.startDate) : null;
    let month = preferred ?? this.currentMonth();
    if (this.monthKey(month) < this.monthKey(this.currentMonth())) {
      month = this.currentMonth();
    }
    if (this.monthKey(month) > this.monthKey(this.maxCalendarMonth())) {
      month = this.maxCalendarMonth();
    }
    this.calendarMonth = month;
    this.loadCalendar(month);
  }

  private loadCalendar(month: Date): void {
    if (!this.vehicleId) {
      return;
    }

    const key = this.monthKey(month);
    const cached = this.calendarCache.get(key);
    if (cached) {
      this.calendarRequestKey = key;
      this.calendarLoading = false;
      this.busyRanges = cached;
      this.calendarError = '';
      return;
    }

    this.calendarRequestKey = key;
    this.calendarLoading = true;
    this.calendarError = '';
    const from = this.toIsoDate(month);
    const to = this.toIsoDate(new Date(month.getFullYear(), month.getMonth() + 1, 1));

    this.vehicleService.availability(this.vehicleId, from, to).subscribe({
      next: availability => {
        if (this.calendarRequestKey !== key) {
          return;
        }
        this.busyRanges = availability.busyRanges;
        this.calendarCache.set(key, availability.busyRanges);
        this.calendarLoading = false;
      },
      error: error => {
        if (this.calendarRequestKey !== key) {
          return;
        }
        this.calendarLoading = false;
        this.calendarError = readErrorMessage(error, 'Impossible de charger le calendrier.');
      }
    });
  }

  private setCalendarMonth(month: Date): void {
    this.calendarMonth = month;
    const key = this.monthKey(month);
    const cached = this.calendarCache.get(key);
    if (cached) {
      this.calendarRequestKey = key;
      this.calendarLoading = false;
      this.busyRanges = cached;
      this.calendarError = '';
      return;
    }
    this.loadCalendar(month);
  }

  private isBusy(date: string): boolean {
    return this.busyRanges.some(range => date >= range.startDate && date < range.endDate);
  }

  private emptyCalendarDay(): CalendarDay {
    return {
      date: '',
      day: 0,
      isPast: false,
      isBusy: false,
      isStart: false,
      isEnd: false,
      isInRange: false,
      isToday: false
    };
  }

  private currentMonth(): Date {
    return this.monthStart(new Date());
  }

  private maxCalendarMonth(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + this.maxCalendarMonths - 1, 1);
  }

  private monthStart(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private monthFromIso(value: string): Date | null {
    const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(value);
    if (!match) {
      return null;
    }
    return new Date(Number(match[1]), Number(match[2]) - 1, 1);
  }

  private monthKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  private toIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }
}
