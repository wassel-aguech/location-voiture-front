import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ImageFallbackDirective } from '../core/image-fallback.directive';
import { ProfileService } from '../profile/profile.service';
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
  firstName = '';
  lastName = '';
  age: number | null = null;
  cin = '';
  phone = '';
  driverEmail = '';
  pickupCity = '';
  notes = '';
  errorMessage = '';
  createdReservation: Reservation | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly vehicleService: VehicleService,
    private readonly reservationService: ReservationService,
    private readonly profileService: ProfileService,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.prefillDriverFromProfile();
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

  get isClient(): boolean {
    return this.auth.currentUser()?.role === 'CLIENT';
  }

  submitReservation(): void {
    if (this.submitting) {
      return;
    }

    const validationMessage = this.validateForm();
    if (validationMessage) {
      this.errorMessage = validationMessage;
      return;
    }
    if (!this.vehicle) {
      this.errorMessage = 'Le véhicule sélectionné ne peut pas être chargé. Retournez à la flotte et réessayez.';
      return;
    }

    this.submitting = true;
    this.errorMessage = '';

    const request: CreateReservationRequest = {
      vehicleId: this.vehicle.id,
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      age: Number(this.age),
      cin: this.cin.trim(),
      phone: this.phone.trim(),
      driverEmail: this.driverEmail.trim(),
      startDate: this.startDate,
      endDate: this.endDate,
      pickupCity: this.pickupCity.trim() || this.vehicle.city,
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

  private validateForm(): string {
    if (!this.isClient) {
      return 'Connectez-vous avec un compte client pour envoyer une réservation.';
    }
    if (!this.startDate || !this.endDate) {
      return 'Choisissez une date de départ et une date de retour.';
    }
    if (this.startDate < this.minDate || this.endDate <= this.startDate) {
      return 'Vérifiez les dates : le retour doit être après le départ et aucune date ne peut être passée.';
    }
    if (this.firstName.trim().length < 2) {
      return 'Saisissez le prénom du conducteur (au moins 2 caractères).';
    }
    if (this.lastName.trim().length < 2) {
      return 'Saisissez le nom du conducteur (au moins 2 caractères).';
    }
    if (this.age === null || !Number.isInteger(Number(this.age)) || this.age < 18 || this.age > 100) {
      return 'L’âge du conducteur doit être compris entre 18 et 100 ans.';
    }
    if (!/^\d{8}$/.test(this.cin.trim())) {
      return 'Le numéro de CIN doit contenir exactement 8 chiffres.';
    }
    if (!/^[0-9+() .-]{6,30}$/.test(this.phone.trim())) {
      return 'Saisissez un numéro de téléphone valide.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.driverEmail.trim())) {
      return 'Saisissez un email valide pour le conducteur.';
    }
    return '';
  }

  private prefillDriverFromProfile(): void {
    if (!this.isClient) {
      return;
    }
    this.profileService.me().subscribe({
      next: profile => {
        const parts = profile.fullName.trim().split(/\s+/).filter(Boolean);
        if (!this.firstName && parts.length > 0) {
          this.firstName = parts[0];
        }
        if (!this.lastName && parts.length > 1) {
          this.lastName = parts.slice(1).join(' ');
        }
        if (!this.phone && profile.phone) {
          this.phone = profile.phone;
        }
        if (!this.driverEmail) {
          this.driverEmail = profile.email;
        }
      },
      error: () => {
        // Le conducteur peut saisir ses informations manuellement si le profil est indisponible.
      }
    });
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
