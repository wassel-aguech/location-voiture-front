import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Agency } from '../agency/agency.models';
import { AgencyService } from '../agency/agency.service';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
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
  imports: [CommonModule, RouterLink, ImageFallbackDirective],
  templateUrl: './agency-detail.component.html',
  styleUrl: './agency-detail.component.css'
})
export class AgencyDetailComponent implements OnInit {
  readonly auth: AuthService;

  agency: Agency | null = null;
  vehicles: Vehicle[] = [];
  loading = true;
  errorMessage = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly agencyService: AgencyService,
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

    this.load(id);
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

  private load(id: number): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      agency: this.agencyService.get(id),
      vehicles: this.vehicleService.search({ agencyId: id }).pipe(catchError(() => of([] as Vehicle[])))
    }).subscribe({
      next: ({ agency, vehicles }) => {
        this.agency = agency;
        this.vehicles = vehicles;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Cette agence est introuvable.');
      }
    });
  }
}
