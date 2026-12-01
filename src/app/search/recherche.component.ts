import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
import { FavoriteService } from '../favorites/favorite.service';
import { VehicleRating } from '../reviews/review.models';
import { ReviewService } from '../reviews/review.service';
import {
  CATEGORY_LABELS,
  DEFAULT_VEHICLE_IMAGE,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  FuelType,
  Transmission,
  Vehicle,
  VehicleCategory
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

interface CategoryOption {
  label: string;
  value: VehicleCategory | 'ALL';
}

type SortValue = 'RELEVANCE' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING_DESC';

interface SortOption {
  label: string;
  value: SortValue;
}

@Component({
  selector: 'app-recherche',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ImageFallbackDirective],
  templateUrl: './recherche.component.html',
  styleUrl: './recherche.component.css'
})
export class RechercheComponent implements OnInit {
  readonly auth: AuthService;
  readonly categories: CategoryOption[] = [
    { label: 'Tous', value: 'ALL' },
    { label: 'Citadine', value: 'CITADINE' },
    { label: 'Berline', value: 'BERLINE' },
    { label: 'SUV', value: 'SUV' },
    { label: 'Premium', value: 'PREMIUM' },
    { label: 'Monospace', value: 'MONOSPACE' },
    { label: 'Utilitaire', value: 'UTILITAIRE' }
  ];
  readonly sortOptions: SortOption[] = [
    { label: 'Pertinence', value: 'RELEVANCE' },
    { label: 'Prix croissant', value: 'PRICE_ASC' },
    { label: 'Prix décroissant', value: 'PRICE_DESC' },
    { label: 'Meilleure note', value: 'RATING_DESC' }
  ];
  readonly transmissions = Object.keys(TRANSMISSION_LABELS) as Transmission[];
  readonly fuels = Object.keys(FUEL_LABELS) as FuelType[];

  vehicles: Vehicle[] = [];
  sortBy: SortValue = 'RELEVANCE';
  ratings: Record<number, VehicleRating> = {};
  selectedCategory: VehicleCategory | 'ALL' = 'ALL';
  selectedTransmission: Transmission | 'ALL' = 'ALL';
  selectedFuel: FuelType | 'ALL' = 'ALL';
  city = '';
  maxPrice: number | null = null;
  startDate = '';
  endDate = '';
  readonly minDate = this.today();
  loading = false;
  errorMessage = '';

  constructor(
    private readonly vehicleService: VehicleService,
    private readonly reviewService: ReviewService,
    private readonly favoriteService: FavoriteService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const params = this.route.snapshot.queryParamMap;
      this.city = params.get('city') ?? '';
      this.startDate = params.get('startDate') ?? '';
      this.endDate = params.get('endDate') ?? '';
      this.selectedCategory = this.parseCategory(params.get('category'));
      this.maxPrice = this.parseMaxPrice(params.get('maxPrice'));
      this.sortBy = this.parseSort(params.get('sort'));
      this.selectedTransmission = this.parseTransmission(params.get('transmission'));
      this.selectedFuel = this.parseFuel(params.get('fuel'));
      this.loadRatings();
      this.loadVehicles();
      this.favoriteService.load();
    }
  }

  selectCategory(category: VehicleCategory | 'ALL'): void {
    this.selectedCategory = category;
    this.loadVehicles();
  }

  loadVehicles(): void {
    this.loading = true;
    this.errorMessage = '';

    const rangeError = this.dateRangeError();
    if (rangeError) {
      this.vehicles = [];
      this.loading = false;
      this.errorMessage = rangeError;
      return;
    }

    this.syncQueryParams();
    this.vehicleService.search({
      city: this.city.trim() || undefined,
      category: this.selectedCategory === 'ALL' ? undefined : this.selectedCategory,
      transmission: this.selectedTransmission === 'ALL' ? undefined : this.selectedTransmission,
      fuel: this.selectedFuel === 'ALL' ? undefined : this.selectedFuel,
      maxPrice: this.maxPrice ?? undefined,
      startDate: this.startDate || undefined,
      endDate: this.endDate || undefined
    }).subscribe({
      next: vehicles => {
        this.vehicles = vehicles;
        this.loading = false;
      },
      error: error => {
        this.vehicles = [];
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Impossible de charger les véhicules pour le moment.');
      }
    });
  }

  resetFilters(): void {
    this.city = '';
    this.maxPrice = null;
    this.selectedCategory = 'ALL';
    this.selectedTransmission = 'ALL';
    this.selectedFuel = 'ALL';
    this.startDate = '';
    this.endDate = '';
    this.sortBy = 'RELEVANCE';
    this.loadVehicles();
  }

  get hasDateRange(): boolean {
    return !!this.startDate && !!this.endDate && this.endDate > this.startDate;
  }

  get sortedVehicles(): Vehicle[] {
    const vehicles = [...this.vehicles];
    switch (this.sortBy) {
      case 'PRICE_ASC':
        return vehicles.sort((a, b) =>
          a.dailyPrice - b.dailyPrice || a.label.localeCompare(b.label));
      case 'PRICE_DESC':
        return vehicles.sort((a, b) =>
          b.dailyPrice - a.dailyPrice || a.label.localeCompare(b.label));
      case 'RATING_DESC':
        return vehicles.sort((a, b) =>
          this.ratingScore(b) - this.ratingScore(a)
          || this.reviewCountFor(b) - this.reviewCountFor(a)
          || a.dailyPrice - b.dailyPrice);
      default:
        return vehicles;
    }
  }

  get sortHint(): string {
    switch (this.sortBy) {
      case 'PRICE_ASC':
        return 'Tarif journalier du plus bas au plus élevé.';
      case 'PRICE_DESC':
        return 'Tarif journalier du plus élevé au plus bas.';
      case 'RATING_DESC':
        return 'Classement par note moyenne, les véhicules sans avis en dernier.';
      default:
        return 'Ordre proposé selon votre recherche.';
    }
  }

  changeSort(value: SortValue): void {
    this.sortBy = value;
    this.syncQueryParams();
  }

  reservationParams(vehicle: Vehicle): Record<string, string | number> {
    return { vehicleId: vehicle.id, ...this.dateParams() };
  }

  dateParams(): Record<string, string> {
    if (!this.hasDateRange) {
      return {};
    }
    return { startDate: this.startDate, endDate: this.endDate };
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

  transmissionName(value: Transmission): string {
    return TRANSMISSION_LABELS[value];
  }

  fuelName(value: FuelType): string {
    return FUEL_LABELS[value];
  }

  imageFor(vehicle: Vehicle): string {
    return vehicle.imageUrl || DEFAULT_VEHICLE_IMAGE;
  }

  ratingFor(vehicle: Vehicle): VehicleRating | null {
    return this.ratings[vehicle.id] ?? null;
  }

  isFavorite(vehicle: Vehicle): boolean {
    return this.favoriteService.isFavorite(vehicle.id);
  }

  toggleFavorite(vehicle: Vehicle): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/connexion']);
      return;
    }
    this.favoriteService.toggle(vehicle.id);
  }

  dashboardLink(): string {
    const role = this.auth.currentUser()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    return '/';
  }

  logout(): void {
    this.favoriteService.clear();
    this.auth.logout();
    this.router.navigate(['/']);
  }

  private dateRangeError(): string {
    if (!this.startDate && !this.endDate) {
      return '';
    }
    if (!this.startDate || !this.endDate) {
      return 'Choisissez une date de départ et une date de retour pour vérifier la disponibilité.';
    }
    if (this.endDate <= this.startDate) {
      return 'La date de retour doit être postérieure à la date de départ.';
    }
    return '';
  }

  private parseSort(value: string | null): SortValue {
    const option = this.sortOptions.find(item => item.value === value);
    return option ? option.value : 'RELEVANCE';
  }

  private parseCategory(value: string | null): VehicleCategory | 'ALL' {
    const option = this.categories.find(item => item.value === value);
    return option ? option.value : 'ALL';
  }

  private parseMaxPrice(value: string | null): number | null {
    const price = Number(value);
    return Number.isFinite(price) && price > 0 ? price : null;
  }

  private parseTransmission(value: string | null): Transmission | 'ALL' {
    return this.transmissions.includes(value as Transmission) ? value as Transmission : 'ALL';
  }

  private parseFuel(value: string | null): FuelType | 'ALL' {
    return this.fuels.includes(value as FuelType) ? value as FuelType : 'ALL';
  }

  private ratingScore(vehicle: Vehicle): number {
    return this.ratings[vehicle.id]?.averageRating ?? 0;
  }

  private reviewCountFor(vehicle: Vehicle): number {
    return this.ratings[vehicle.id]?.reviewCount ?? 0;
  }

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }

  private syncQueryParams(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        city: this.city.trim() || null,
        category: this.selectedCategory === 'ALL' ? null : this.selectedCategory,
        maxPrice: this.maxPrice ?? null,
        startDate: this.startDate || null,
        endDate: this.endDate || null,
        transmission: this.selectedTransmission === 'ALL' ? null : this.selectedTransmission,
        fuel: this.selectedFuel === 'ALL' ? null : this.selectedFuel,
        sort: this.sortBy === 'RELEVANCE' ? null : this.sortBy
      },
      replaceUrl: true
    });
  }

  private loadRatings(): void {
    this.reviewService.ratings().subscribe({
      next: ratings => {
        this.ratings = ratings.reduce<Record<number, VehicleRating>>((acc, rating) => {
          acc[rating.vehicleId] = rating;
          return acc;
        }, {});
      },
      error: () => {
        this.ratings = {};
      }
    });
  }
}
