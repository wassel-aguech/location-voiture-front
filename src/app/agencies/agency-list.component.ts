import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Agency } from '../agency/agency.models';
import { AgencyService } from '../agency/agency.service';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { AgencyReviewService } from '../reviews/agency-review.service';
import { AgencyRating } from '../reviews/review.models';
import { Vehicle } from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

interface AgencyCard {
  agency: Agency;
  vehicleCount: number;
  minPrice: number | null;
  averageRating: number | null;
  reviewCount: number;
}

@Component({
  selector: 'app-agency-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './agency-list.component.html',
  styleUrl: './agency-list.component.css'
})
export class AgencyListComponent implements OnInit {
  readonly auth: AuthService;

  agencies: AgencyCard[] = [];
  loading = true;
  errorMessage = '';
  searchTerm = '';
  selectedCity = 'ALL';

  constructor(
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
    if (isPlatformBrowser(this.platformId)) {
      this.load();
    }
  }

  get cities(): string[] {
    return Array.from(new Set(this.agencies.map(card => card.agency.city))).sort();
  }

  get filteredAgencies(): AgencyCard[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.agencies.filter(card => {
      if (this.selectedCity !== 'ALL' && card.agency.city !== this.selectedCity) {
        return false;
      }
      if (!term) {
        return true;
      }
      return card.agency.name.toLowerCase().includes(term)
        || card.agency.city.toLowerCase().includes(term)
        || (card.agency.description ?? '').toLowerCase().includes(term);
    });
  }

  get totalVehicles(): number {
    return this.agencies.reduce((total, card) => total + card.vehicleCount, 0);
  }

  get hasActiveFilters(): boolean {
    return this.searchTerm.trim().length > 0 || this.selectedCity !== 'ALL';
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      agencies: this.agencyService.list(),
      vehicles: this.vehicleService.search({}).pipe(catchError(() => of([] as Vehicle[]))),
      ratings: this.agencyReviewService.ratings().pipe(catchError(() => of([] as AgencyRating[])))
    }).subscribe({
      next: ({ agencies, vehicles, ratings }) => {
        const vehiclesByAgency = new Map<number, Vehicle[]>();
        for (const vehicle of vehicles) {
          const list = vehiclesByAgency.get(vehicle.agencyId) ?? [];
          list.push(vehicle);
          vehiclesByAgency.set(vehicle.agencyId, list);
        }

        const ratingsByAgency = new Map<number, AgencyRating>();
        for (const rating of ratings) {
          ratingsByAgency.set(rating.agencyId, rating);
        }

        this.agencies = agencies.map(agency => {
          const fleet = vehiclesByAgency.get(agency.id) ?? [];
          const minPrice = fleet.length > 0
            ? Math.min(...fleet.map(vehicle => vehicle.dailyPrice))
            : null;
          const rating = ratingsByAgency.get(agency.id);
          return {
            agency,
            vehicleCount: fleet.length,
            minPrice,
            averageRating: rating?.reviewCount ? rating.averageRating : null,
            reviewCount: rating?.reviewCount ?? 0
          };
        });
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Impossible de charger les agences.');
      }
    });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedCity = 'ALL';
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
}
