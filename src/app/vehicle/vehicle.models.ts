export type VehicleCategory = 'CITADINE' | 'BERLINE' | 'SUV' | 'PREMIUM' | 'MONOSPACE' | 'UTILITAIRE';
export type Transmission = 'MANUELLE' | 'AUTOMATIQUE';
export type FuelType = 'ESSENCE' | 'DIESEL' | 'HYBRIDE' | 'ELECTRIQUE';
export type VehicleStatus = 'AVAILABLE' | 'RENTED' | 'MAINTENANCE' | 'INACTIVE';

export interface Vehicle {
  id: number;
  agencyId: number;
  agencyName: string;
  agencyCity: string;
  brand: string;
  model: string;
  label: string;
  productionYear: number;
  category: VehicleCategory;
  transmission: Transmission;
  fuel: FuelType;
  seats: number;
  doors: number;
  dailyPrice: number;
  city: string;
  description: string | null;
  imageUrl: string | null;
  status: VehicleStatus;
  nextOilChangeDate: string | null;
  nextRevisionDate: string | null;
  insuranceExpiryDate: string | null;
  technicalInspectionDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleRequest {
  brand: string;
  model: string;
  productionYear: number;
  category: VehicleCategory;
  transmission: Transmission;
  fuel: FuelType;
  seats: number;
  doors: number;
  dailyPrice: number;
  city: string;
  description: string;
  imageUrl: string;
  status: VehicleStatus;
  nextOilChangeDate: string | null;
  nextRevisionDate: string | null;
  insuranceExpiryDate: string | null;
  technicalInspectionDate: string | null;
}

export interface VehicleFilters {
  query?: string;
  city?: string;
  category?: VehicleCategory;
  transmission?: Transmission;
  fuel?: FuelType;
  maxPrice?: number;
  agencyId?: number;
  startDate?: string;
  endDate?: string;
}

export interface BusyRange {
  startDate: string;
  endDate: string;
}

export interface VehicleAvailability {
  vehicleId: number;
  busyRanges: BusyRange[];
}

export interface VehicleBlock {
  id: number;
  vehicleId: number;
  startDate: string;
  endDate: string;
  reason: string | null;
  createdAt: string;
}

export interface VehicleBlockRequest {
  startDate: string;
  endDate: string;
  reason: string;
}

export const CATEGORY_LABELS: Record<VehicleCategory, string> = {
  CITADINE: 'Citadine',
  BERLINE: 'Berline',
  SUV: 'SUV',
  PREMIUM: 'Premium',
  MONOSPACE: 'Monospace',
  UTILITAIRE: 'Utilitaire'
};

export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  MANUELLE: 'Manuelle',
  AUTOMATIQUE: 'Automatique'
};

export const FUEL_LABELS: Record<FuelType, string> = {
  ESSENCE: 'Essence',
  DIESEL: 'Diesel',
  HYBRIDE: 'Hybride',
  ELECTRIQUE: 'Électrique'
};

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  AVAILABLE: 'Disponible',
  RENTED: 'Loué',
  MAINTENANCE: 'Maintenance',
  INACTIVE: 'Inactif'
};

export const DEFAULT_VEHICLE_IMAGE =
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=85';
