import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
import { CreateReservationRequest, Reservation } from './reservation.models';
import { ReservationService } from './reservation.service';
import {
  CATEGORY_LABELS,
  DEFAULT_VEHICLE_IMAGE,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  Vehicle
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

@Component({
  selector: 'app-reservation',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ImageFallbackDirective],
  templateUrl: './reservation.component.html',
  styleUrl: './reservation.component.css'
})
export class ReservationComponent implements OnInit {
  readonly auth: AuthService;
  readonly minDate = this.today();

  vehicle: Vehicle | null = null;
  loading = false;
  submitting = false;
  vehicleId: number | null = null;
  startDate = '';
  endDate = '';
  pickupCity = '';
  notes = '';
  errorMessage = '';
  createdReservation: Reservation | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly vehicleService: VehicleService,
    private readonly reservationService: ReservationService,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.route.queryParamMap.subscribe(params => {
      const rawId = params.get('vehicleId');
      this.vehicleId = rawId ? Number(rawId) : null;
      this.prefillDates(params.get('startDate'), params.get('endDate'));

      if (!this.vehicleId || Number.isNaN(this.vehicleId)) {
        this.errorMessage = 'Aucun véhicule sélectionné. Choisissez une voiture dans la flotte.';
        return;
      }

      this.loadVehicle(this.vehicleId);
    });
  }

  get days(): number {
    if (!this.startDate || !this.endDate) return 0;
    const start = new Date(this.startDate).getTime();
    const end = new Date(this.endDate).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
    return Math.round((end - start) / 86_400_000);
  }

  get totalPrice(): number {
    return this.vehicle ? this.vehicle.dailyPrice * this.days : 0;
  }

  get canSubmit(): boolean {
    return !!this.vehicle
      && this.auth.currentUser()?.role === 'CLIENT'
      && this.days > 0
      && !this.submitting;
  }

  get isClient(): boolean {
    return this.auth.currentUser()?.role === 'CLIENT';
  }

  submitReservation(): void {
    if (!this.canSubmit || !this.vehicle) {
      return;
    }

    this.submitting = true;
    this.errorMessage = '';

    const request: CreateReservationRequest = {
      vehicleId: this.vehicle.id,
      startDate: this.startDate,
      endDate: this.endDate,
      pickupCity: this.pickupCity || this.vehicle.city,
      notes: this.notes.trim()
    };

    this.reservationService.create(request).subscribe({
      next: reservation => {
        this.createdReservation = reservation;
        this.submitting = false;
      },
      error: error => {
        this.submitting = false;
        this.errorMessage = readErrorMessage(error, 'Impossible d’enregistrer la réservation.');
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

  private loadVehicle(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.vehicleService.get(id).subscribe({
      next: vehicle => {
        this.vehicle = vehicle;
        this.pickupCity = vehicle.city;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage = readErrorMessage(error, 'Ce véhicule est introuvable.');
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

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }
}
