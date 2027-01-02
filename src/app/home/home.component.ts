import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Agency } from '../agency/agency.models';
import { AgencyService } from '../agency/agency.service';
import { AuthService } from '../auth/auth.service';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
import { AgencyReviewService } from '../reviews/agency-review.service';
import { AgencyRating, VehicleRating } from '../reviews/review.models';
import { ReviewService } from '../reviews/review.service';
import {
  CATEGORY_LABELS,
  DEFAULT_VEHICLE_IMAGE,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  Vehicle
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

interface TopAgency {
  agency: Agency;
  averageRating: number;
  reviewCount: number;
  vehicleCount: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ImageFallbackDirective],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  readonly auth = inject(AuthService);

  mobileMenuOpen = false;
  searchCity = 'Tunis';
  searchStartDate = '';
  searchEndDate = '';
  searchError = '';
  readonly minDate = this.today();

  featuredVehicles: Vehicle[] = [];
  topAgencies: TopAgency[] = [];
  vehicleCount = 0;
  overallRating = 0;
  totalReviewCount = 0;

  constructor(
    private readonly router: Router,
    private readonly agencyService: AgencyService,
    private readonly agencyReviewService: AgencyReviewService,
    private readonly reviewService: ReviewService,
    private readonly vehicleService: VehicleService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadHomeData();
    }
  }

  dashboardLink(): string | null {
    const role = this.auth.currentUser()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    return null;
  }

  initials(name: string): string {
    const initials = name.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join('');
    return initials || 'D';
  }

  ratingText(rating: number): string {
    return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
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

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }

  logout(): void {
    this.auth.logout();
    this.mobileMenuOpen = false;
    this.router.navigate(['/']);
  }

  submitSearch(): void {
    this.searchError = '';

    if ((this.searchStartDate && !this.searchEndDate) || (!this.searchStartDate && this.searchEndDate)) {
      this.searchError = 'Choisissez une date de départ et une date de retour pour lancer la recherche.';
      return;
    }
    if (this.searchStartDate && this.searchEndDate && this.searchEndDate <= this.searchStartDate) {
      this.searchError = 'La date de retour doit être postérieure à la date de départ.';
      return;
    }

    const queryParams: Record<string, string> = {};
    if (this.searchCity) {
      queryParams['city'] = this.searchCity;
    }
    if (this.searchStartDate) {
      queryParams['startDate'] = this.searchStartDate;
      queryParams['endDate'] = this.searchEndDate;
    }
    this.router.navigate(['/recherche'], { queryParams });
  }

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }

  private loadHomeData(): void {
    forkJoin({
      agencies: this.agencyService.list().pipe(catchError(() => of([] as Agency[]))),
      agencyRatings: this.agencyReviewService.ratings().pipe(catchError(() => of([] as AgencyRating[]))),
      vehicleRatings: this.reviewService.ratings().pipe(catchError(() => of([] as VehicleRating[]))),
      vehicles: this.vehicleService.search({}).pipe(catchError(() => of([] as Vehicle[]))),
      featured: this.vehicleService.featured(12).pipe(catchError(() => of([] as Vehicle[])))
    }).subscribe({
      next: ({ agencies, agencyRatings, vehicleRatings, vehicles, featured }) => {
        this.featuredVehicles = this.pickFeaturedVehicles(featured);
        this.vehicleCount = vehicles.length;
        this.updateOverallRating(agencyRatings, vehicleRatings);

        const ratingsByAgency = new Map<number, AgencyRating>();
        for (const rating of agencyRatings) {
          ratingsByAgency.set(rating.agencyId, rating);
        }

        const vehicleCounts = new Map<number, number>();
        for (const vehicle of vehicles) {
          vehicleCounts.set(vehicle.agencyId, (vehicleCounts.get(vehicle.agencyId) ?? 0) + 1);
        }

        this.topAgencies = agencies
          .filter(agency => agency.status === 'ACTIVE')
          .map(agency => {
            const rating = ratingsByAgency.get(agency.id);
            if (!rating || rating.reviewCount === 0) {
              return null;
            }
            return {
              agency,
              averageRating: rating.averageRating,
              reviewCount: rating.reviewCount,
              vehicleCount: vehicleCounts.get(agency.id) ?? 0
            };
          })
          .filter((item): item is TopAgency => item !== null)
          .sort((first, second) =>
            second.averageRating - first.averageRating || second.reviewCount - first.reviewCount)
          .slice(0, 3);
      }
    });
  }

  private pickFeaturedVehicles(vehicles: Vehicle[]): Vehicle[] {
    const selected: Vehicle[] = [];
    const agencies = new Set<number>();

    for (const vehicle of vehicles) {
      if (agencies.has(vehicle.agencyId)) {
        continue;
      }
      agencies.add(vehicle.agencyId);
      selected.push(vehicle);
      if (selected.length === 3) {
        return selected;
      }
    }

    for (const vehicle of vehicles) {
      if (selected.length === 3) {
        break;
      }
      if (!selected.includes(vehicle)) {
        selected.push(vehicle);
      }
    }
    return selected;
  }

  private updateOverallRating(agencyRatings: AgencyRating[], vehicleRatings: VehicleRating[]): void {
    const agencyCount = agencyRatings.reduce((total, rating) => total + rating.reviewCount, 0);
    const agencySum = agencyRatings.reduce(
      (total, rating) => total + rating.averageRating * rating.reviewCount, 0);
    const vehicleCount = vehicleRatings.reduce((total, rating) => total + rating.reviewCount, 0);
    const vehicleSum = vehicleRatings.reduce(
      (total, rating) => total + rating.averageRating * rating.reviewCount, 0);

    this.totalReviewCount = agencyCount + vehicleCount;
    this.overallRating = this.totalReviewCount === 0
      ? 0
      : Math.round(((agencySum + vehicleSum) / this.totalReviewCount) * 10) / 10;
  }
}
