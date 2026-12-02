import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Agency, AgencyRequest } from '../agency/agency.models';
import { AgencyService } from '../agency/agency.service';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { AppNotification } from '../notifications/notification.models';
import { NotificationService } from '../notifications/notification.service';
import { RESERVATION_STATUS_LABELS, Reservation, ReservationStatus } from '../reservation/reservation.models';
import { ReservationService } from '../reservation/reservation.service';
import {
  CATEGORY_LABELS,
  DEFAULT_VEHICLE_IMAGE,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  VEHICLE_STATUS_LABELS,
  Vehicle,
  VehicleBlock,
  VehicleBlockRequest,
  VehicleCategory,
  VehicleRequest,
  VehicleStatus
} from '../vehicle/vehicle.models';
import { VehicleService } from '../vehicle/vehicle.service';

type AgencyTab = 'vehicles' | 'reservations' | 'notifications';

@Component({
  selector: 'app-agency-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './agency-dashboard.component.html',
  styleUrl: './agency-dashboard.component.css'
})
export class AgencyDashboardComponent implements OnInit {
  readonly auth: AuthService;
  readonly categories = Object.keys(CATEGORY_LABELS) as VehicleCategory[];
  readonly transmissions = Object.keys(TRANSMISSION_LABELS) as Array<keyof typeof TRANSMISSION_LABELS>;
  readonly fuels = Object.keys(FUEL_LABELS) as Array<keyof typeof FUEL_LABELS>;
  readonly vehicleStatuses = Object.keys(VEHICLE_STATUS_LABELS) as VehicleStatus[];

  activeTab: AgencyTab = 'vehicles';

  agency: Agency | null = null;
  agencyLoading = true;
  agencyError = '';
  showAgencyForm = false;
  savingAgency = false;
  agencyForm: AgencyRequest = this.emptyAgencyForm();

  vehicles: Vehicle[] = [];
  vehiclesLoading = false;
  vehicleError = '';
  showVehicleForm = false;
  savingVehicle = false;
  editingVehicleId: number | null = null;
  vehicleForm: VehicleRequest = this.emptyVehicleForm();

  reservations: Reservation[] = [];
  reservationsLoading = false;
  reservationError = '';
  updatingReservationId: number | null = null;

  blocksVehicleId: number | null = null;
  blocks: VehicleBlock[] = [];
  blocksLoading = false;
  blockError = '';
  savingBlock = false;
  deletingBlockId: number | null = null;
  blockForm: VehicleBlockRequest = this.emptyBlockForm();

  notifications: AppNotification[] = [];
  notificationsLoading = false;
  notificationError = '';

  constructor(
    private readonly agencyService: AgencyService,
    private readonly vehicleService: VehicleService,
    private readonly reservationService: ReservationService,
    private readonly notificationService: NotificationService,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadAgency();
    }
  }

  get unreadNotifications(): number {
    return this.notifications.filter(notification => !notification.read).length;
  }

  get pendingReservations(): number {
    return this.reservations.filter(reservation => reservation.status === 'PENDING').length;
  }

  get agencyStatusLabel(): string {
    return this.agency?.status === 'SUSPENDED' ? 'Suspendue' : 'Active';
  }

  loadAgency(): void {
    this.agencyLoading = true;
    this.agencyError = '';
    this.agencyService.getMine().subscribe({
      next: agency => {
        this.agency = agency;
        this.agencyLoading = false;
        if (agency) {
          this.agencyForm = this.formFromAgency(agency);
          this.loadAll();
        } else {
          this.agencyForm = this.emptyAgencyForm();
          this.showAgencyForm = true;
        }
      },
      error: error => {
        this.agencyLoading = false;
        this.agencyError = readErrorMessage(error, 'Impossible de charger votre agence.');
      }
    });
  }

  loadAll(): void {
    this.loadVehicles();
    this.loadReservations();
    this.loadNotifications();
  }

  loadVehicles(): void {
    this.vehiclesLoading = true;
    this.vehicleError = '';
    this.vehicleService.mine().subscribe({
      next: vehicles => {
        this.vehicles = vehicles;
        this.vehiclesLoading = false;
      },
      error: error => {
        this.vehiclesLoading = false;
        this.vehicleError = readErrorMessage(error, 'Impossible de charger vos véhicules.');
      }
    });
  }

  loadReservations(): void {
    this.reservationsLoading = true;
    this.reservationError = '';
    this.reservationService.agency().subscribe({
      next: reservations => {
        this.reservations = reservations;
        this.reservationsLoading = false;
      },
      error: error => {
        this.reservationsLoading = false;
        this.reservationError = readErrorMessage(error, 'Impossible de charger les réservations.');
      }
    });
  }

  loadNotifications(): void {
    this.notificationsLoading = true;
    this.notificationError = '';
    this.notificationService.mine().subscribe({
      next: notifications => {
        this.notifications = notifications;
        this.notificationsLoading = false;
      },
      error: error => {
        this.notificationsLoading = false;
        this.notificationError = readErrorMessage(error, 'Impossible de charger les notifications.');
      }
    });
  }

  selectTab(tab: AgencyTab): void {
    this.activeTab = tab;
  }

  startAgencyEdit(): void {
    if (!this.agency) {
      this.agencyForm = this.emptyAgencyForm();
    } else {
      this.agencyForm = this.formFromAgency(this.agency);
    }
    this.showAgencyForm = true;
  }

  cancelAgencyEdit(): void {
    if (!this.agency) {
      return;
    }
    this.showAgencyForm = false;
    this.agencyForm = this.formFromAgency(this.agency);
  }

  saveAgency(): void {
    if (this.savingAgency || !this.agencyForm.name.trim() || !this.agencyForm.city.trim()) {
      return;
    }

    this.savingAgency = true;
    this.agencyError = '';
    const request = { ...this.agencyForm };
    const action = this.agency
      ? this.agencyService.update(request)
      : this.agencyService.create(request);

    action.subscribe({
      next: agency => {
        this.agency = agency;
        this.agencyForm = this.formFromAgency(agency);
        this.showAgencyForm = false;
        this.savingAgency = false;
        this.loadAll();
      },
      error: error => {
        this.savingAgency = false;
        this.agencyError = readErrorMessage(error, 'Impossible d’enregistrer votre agence.');
      }
    });
  }

  startCreateVehicle(): void {
    this.editingVehicleId = null;
    this.vehicleForm = this.emptyVehicleForm();
    this.vehicleForm.city = this.agency?.city ?? '';
    this.showVehicleForm = true;
    this.activeTab = 'vehicles';
  }

  startEditVehicle(vehicle: Vehicle): void {
    this.editingVehicleId = vehicle.id;
    this.vehicleForm = {
      brand: vehicle.brand,
      model: vehicle.model,
      productionYear: vehicle.productionYear,
      category: vehicle.category,
      transmission: vehicle.transmission,
      fuel: vehicle.fuel,
      seats: vehicle.seats,
      doors: vehicle.doors,
      dailyPrice: vehicle.dailyPrice,
      city: vehicle.city,
      description: vehicle.description ?? '',
      imageUrl: vehicle.imageUrl ?? '',
      status: vehicle.status
    };
    this.showVehicleForm = true;
    this.activeTab = 'vehicles';
  }

  cancelVehicleForm(): void {
    this.showVehicleForm = false;
    this.editingVehicleId = null;
    this.vehicleForm = this.emptyVehicleForm();
  }

  saveVehicle(): void {
    if (this.savingVehicle || !this.vehicleForm.brand.trim() || !this.vehicleForm.model.trim()) {
      return;
    }

    this.savingVehicle = true;
    this.vehicleError = '';
    const request: VehicleRequest = {
      ...this.vehicleForm,
      productionYear: Number(this.vehicleForm.productionYear),
      seats: Number(this.vehicleForm.seats),
      doors: Number(this.vehicleForm.doors),
      dailyPrice: Number(this.vehicleForm.dailyPrice)
    };

    const action = this.editingVehicleId
      ? this.vehicleService.update(this.editingVehicleId, request)
      : this.vehicleService.create(request);

    action.subscribe({
      next: () => {
        this.savingVehicle = false;
        this.showVehicleForm = false;
        this.editingVehicleId = null;
        this.loadVehicles();
      },
      error: error => {
        this.savingVehicle = false;
        this.vehicleError = readErrorMessage(error, 'Impossible d’enregistrer ce véhicule.');
      }
    });
  }

  changeVehicleStatus(vehicle: Vehicle, status: VehicleStatus): void {
    if (vehicle.status === status) {
      return;
    }
    this.vehicleService.updateStatus(vehicle.id, status).subscribe({
      next: updated => {
        this.vehicles = this.vehicles.map(item => item.id === updated.id ? updated : item);
      },
      error: error => {
        this.vehicleError = readErrorMessage(error, 'Impossible de modifier le statut du véhicule.');
      }
    });
  }

  deleteVehicle(vehicle: Vehicle): void {
    if (!window.confirm(`Supprimer définitivement ${vehicle.label} ?`)) {
      return;
    }
    this.vehicleService.delete(vehicle.id).subscribe({
      next: () => {
        this.vehicles = this.vehicles.filter(item => item.id !== vehicle.id);
        if (this.blocksVehicleId === vehicle.id) {
          this.closeBlocks();
        }
      },
      error: error => {
        this.vehicleError = readErrorMessage(error, 'Impossible de supprimer ce véhicule.');
      }
    });
  }

  get today(): string {
    return this.toIsoDate(new Date());
  }

  toggleBlocks(vehicle: Vehicle): void {
    if (this.blocksVehicleId === vehicle.id) {
      this.closeBlocks();
      return;
    }
    this.blocksVehicleId = vehicle.id;
    this.blocks = [];
    this.blockForm = this.emptyBlockForm();
    this.blockError = '';
    this.loadBlocks(vehicle.id);
  }

  closeBlocks(): void {
    this.blocksVehicleId = null;
    this.blocks = [];
    this.blocksLoading = false;
    this.blockError = '';
    this.blockForm = this.emptyBlockForm();
  }

  loadBlocks(vehicleId: number): void {
    this.blocksLoading = true;
    this.blockError = '';
    this.vehicleService.blocks(vehicleId).subscribe({
      next: blocks => {
        if (this.blocksVehicleId !== vehicleId) {
          return;
        }
        this.blocks = blocks;
        this.blocksLoading = false;
      },
      error: error => {
        if (this.blocksVehicleId !== vehicleId) {
          return;
        }
        this.blocksLoading = false;
        this.blockError = readErrorMessage(error, 'Impossible de charger les indisponibilités.');
      }
    });
  }

  saveBlock(): void {
    if (this.savingBlock || this.blocksVehicleId === null
        || !this.blockForm.startDate || !this.blockForm.endDate) {
      return;
    }

    const vehicleId = this.blocksVehicleId;
    this.savingBlock = true;
    this.blockError = '';
    const request: VehicleBlockRequest = {
      startDate: this.blockForm.startDate,
      endDate: this.blockForm.endDate,
      reason: this.blockForm.reason.trim()
    };

    this.vehicleService.createBlock(vehicleId, request).subscribe({
      next: block => {
        if (this.blocksVehicleId === vehicleId) {
          this.blocks = [...this.blocks, block]
            .sort((left, right) => left.startDate.localeCompare(right.startDate));
          this.blockForm = this.emptyBlockForm();
        }
        this.savingBlock = false;
      },
      error: error => {
        this.savingBlock = false;
        this.blockError = readErrorMessage(error, 'Impossible de bloquer ces dates.');
      }
    });
  }

  deleteBlock(block: VehicleBlock): void {
    if (this.deletingBlockId !== null || this.blocksVehicleId === null) {
      return;
    }
    if (!window.confirm(
      `Retirer l'indisponibilité du ${this.formatDate(block.startDate)} au ${this.formatDate(block.endDate)} ?`
    )) {
      return;
    }

    const vehicleId = this.blocksVehicleId;
    this.deletingBlockId = block.id;
    this.blockError = '';
    this.vehicleService.deleteBlock(vehicleId, block.id).subscribe({
      next: () => {
        if (this.blocksVehicleId === vehicleId) {
          this.blocks = this.blocks.filter(item => item.id !== block.id);
        }
        this.deletingBlockId = null;
      },
      error: error => {
        this.deletingBlockId = null;
        this.blockError = readErrorMessage(error, 'Impossible de retirer cette indisponibilité.');
      }
    });
  }

  updateReservationStatus(reservation: Reservation, status: ReservationStatus): void {
    if (this.updatingReservationId !== null) {
      return;
    }
    if (status === 'REJECTED' && !window.confirm(`Refuser la réservation ${reservation.reference} ?`)) {
      return;
    }

    this.updatingReservationId = reservation.id;
    this.reservationError = '';
    this.reservationService.updateStatus(reservation.id, status).subscribe({
      next: updated => {
        this.reservations = this.reservations.map(item => item.id === updated.id ? updated : item);
        this.updatingReservationId = null;
      },
      error: error => {
        this.updatingReservationId = null;
        this.reservationError = readErrorMessage(error, 'Impossible de modifier cette réservation.');
      }
    });
  }

  markNotificationRead(notification: AppNotification): void {
    if (notification.read) {
      return;
    }
    this.notificationService.markRead(notification.id).subscribe({
      next: updated => {
        this.notifications = this.notifications.map(item => item.id === updated.id ? updated : item);
      },
      error: error => {
        this.notificationError = readErrorMessage(error, 'Impossible de marquer cette notification.');
      }
    });
  }

  resetNotificationError(): void {
    this.notificationError = '';
  }

  statusLabel(status: ReservationStatus): string {
    return RESERVATION_STATUS_LABELS[status];
  }

  statusClass(status: ReservationStatus): string {
    return `status status--${status.toLowerCase()}`;
  }

  vehicleStatusLabel(status: VehicleStatus): string {
    return VEHICLE_STATUS_LABELS[status];
  }

  vehicleStatusClass(status: VehicleStatus): string {
    return `vehicle-status vehicle-status--${status.toLowerCase()}`;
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

  formatDate(value: string): string {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatDateTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }

  private formFromAgency(agency: Agency): AgencyRequest {
    return {
      name: agency.name,
      description: agency.description ?? '',
      address: agency.address ?? '',
      city: agency.city,
      phone: agency.phone ?? '',
      email: agency.email ?? '',
      logoUrl: agency.logoUrl ?? ''
    };
  }

  private emptyAgencyForm(): AgencyRequest {
    return {
      name: '',
      description: '',
      address: '',
      city: '',
      phone: '',
      email: this.auth?.currentUser()?.email ?? '',
      logoUrl: ''
    };
  }

  private emptyVehicleForm(): VehicleRequest {
    return {
      brand: '',
      model: '',
      productionYear: new Date().getFullYear(),
      category: 'CITADINE',
      transmission: 'MANUELLE',
      fuel: 'ESSENCE',
      seats: 5,
      doors: 5,
      dailyPrice: 80,
      city: '',
      description: '',
      imageUrl: '',
      status: 'AVAILABLE'
    };
  }

  private emptyBlockForm(): VehicleBlockRequest {
    return {
      startDate: this.toIsoDate(new Date()),
      endDate: '',
      reason: ''
    };
  }

  private toIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
