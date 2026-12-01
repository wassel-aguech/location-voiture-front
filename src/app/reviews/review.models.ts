export interface VehicleReview {
  id: number;
  vehicleId: number;
  userId: number;
  userName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRequest {
  rating: number;
  comment: string;
}

export interface ReviewSummary {
  averageRating: number;
  reviewCount: number;
}

export interface VehicleRating {
  vehicleId: number;
  averageRating: number;
  reviewCount: number;
}

export interface AdminReview {
  id: number;
  vehicleId: number;
  vehicleLabel: string;
  userId: number;
  userName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyReview {
  id: number;
  agencyId: number;
  userId: number;
  userName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyRating {
  agencyId: number;
  averageRating: number;
  reviewCount: number;
}

export interface AdminAgencyReview {
  id: number;
  agencyId: number;
  agencyName: string;
  userId: number;
  userName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}
