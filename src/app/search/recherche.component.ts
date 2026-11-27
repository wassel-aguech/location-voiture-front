import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
import {
  CATEGORY_LABELS,
  DEFAULT_VEHICLE_IMAGE,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  Vehicle,
  VehicleCategory
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

interface CategoryOption {
  label: string;
  value: VehicleCategory | 'ALL';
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
    { label: 'Monospace', value: 'MONOSPACE' }
  ];

  vehicles: Vehicle[] = [];
  selectedCategory: VehicleCategory | 'ALL' = 'ALL';
  city = '';
  maxPrice: number | null = null;
  loading = false;
  errorMessage = '';

  constructor(
    private readonly vehicleService: VehicleService,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadVehicles();
    }
  }

  selectCategory(category: VehicleCategory | 'ALL'): void {
    this.selectedCategory = category;
    this.loadVehicles();
  }

  loadVehicles(): void {
    this.loading = true;
    this.errorMessage = '';

    this.vehicleService.search({
      city: this.city.trim() || undefined,
      category: this.selectedCategory === 'ALL' ? undefined : this.selectedCategory,
      maxPrice: this.maxPrice ?? undefined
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

  dashboardLink(): string {
    const role = this.auth.currentUser()?.role;
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    return '/';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
