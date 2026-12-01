import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Agency } from '../agency/agency.models';
import { AgencyService } from '../agency/agency.service';
import { AuthService } from '../auth/auth.service';
import { AgencyReviewService } from '../reviews/agency-review.service';
import { AgencyRating } from '../reviews/review.models';
import { Vehicle } from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

interface VehicleCard {
  name: string;
  category: string;
  image: string;
  price: number;
  seats: number;
  transmission: string;
  fuel: string;
}

interface TopAgency {
  agency: Agency;
  averageRating: number;
  reviewCount: number;
  vehicleCount: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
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
  topAgencies: TopAgency[] = [];

  constructor(
    private readonly router: Router,
    private readonly agencyService: AgencyService,
    private readonly agencyReviewService: AgencyReviewService,
    private readonly vehicleService: VehicleService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadTopAgencies();
    }
  }

  vehicles: VehicleCard[] = [
    {
      name: 'Audi A5 Sportback',
      category: 'Premium',
      image: 'https://images.unsplash.com/photo-1616422285623-13ff0162193c?auto=format&fit=crop&w=900&q=85',
      price: 89,
      seats: 5,
      transmission: 'Automatique',
      fuel: 'Essence'
    },
    {
      name: 'Range Rover Evoque',
      category: 'SUV',
      image: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=900&q=85',
      price: 115,
      seats: 5,
      transmission: 'Automatique',
      fuel: 'Hybride'
    },
    {
      name: 'Mercedes-Benz C-Class',
      category: 'Berline',
      image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=85',
      price: 102,
      seats: 5,
      transmission: 'Automatique',
      fuel: 'Diesel'
    }
  ];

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

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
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

  private loadTopAgencies(): void {
    forkJoin({
      agencies: this.agencyService.list().pipe(catchError(() => of([] as Agency[]))),
      ratings: this.agencyReviewService.ratings().pipe(catchError(() => of([] as AgencyRating[]))),
      vehicles: this.vehicleService.search({}).pipe(catchError(() => of([] as Vehicle[])))
    }).subscribe({
      next: ({ agencies, ratings, vehicles }) => {
        const ratingsByAgency = new Map<number, AgencyRating>();
        for (const rating of ratings) {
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
}
