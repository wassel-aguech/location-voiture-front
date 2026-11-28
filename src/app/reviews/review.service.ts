import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import { AdminReview, ReviewRequest, ReviewSummary, VehicleRating, VehicleReview } from './review.models';
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly apiUrl = `${API_URL}/vehicles`;

  constructor(private readonly http: HttpClient) {
  }

  ratings(): Observable<VehicleRating[]> {
    return this.http.get<VehicleRating[]>(`${this.apiUrl}/ratings`);
  }

  list(vehicleId: number): Observable<VehicleReview[]> {
    return this.http.get<VehicleReview[]>(`${this.apiUrl}/${vehicleId}/reviews`);
  }

  summary(vehicleId: number): Observable<ReviewSummary> {
    return this.http.get<ReviewSummary>(`${this.apiUrl}/${vehicleId}/reviews/summary`);
  }

  create(vehicleId: number, request: ReviewRequest): Observable<VehicleReview> {
    return this.http.post<VehicleReview>(`${this.apiUrl}/${vehicleId}/reviews`, request);
  }

  updateMine(vehicleId: number, request: ReviewRequest): Observable<VehicleReview> {
    return this.http.put<VehicleReview>(`${this.apiUrl}/${vehicleId}/reviews/me`, request);
  }

  deleteMine(vehicleId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${vehicleId}/reviews/me`);
  }

  adminList(): Observable<AdminReview[]> {
    return this.http.get<AdminReview[]>(`${this.apiUrl}/admin/reviews`);
  }

  adminDelete(reviewId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/reviews/${reviewId}`);
  }
}
