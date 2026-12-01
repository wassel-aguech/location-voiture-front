import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import {
  AdminAgencyReview,
  AgencyRating,
  AgencyReview,
  ReviewRequest,
  ReviewSummary
} from './review.models';

@Injectable({ providedIn: 'root' })
export class AgencyReviewService {
  private readonly apiUrl = `${API_URL}/agencies`;

  constructor(private readonly http: HttpClient) {
  }

  ratings(): Observable<AgencyRating[]> {
    return this.http.get<AgencyRating[]>(`${this.apiUrl}/ratings`);
  }

  list(agencyId: number): Observable<AgencyReview[]> {
    return this.http.get<AgencyReview[]>(`${this.apiUrl}/${agencyId}/reviews`);
  }

  summary(agencyId: number): Observable<ReviewSummary> {
    return this.http.get<ReviewSummary>(`${this.apiUrl}/${agencyId}/reviews/summary`);
  }

  create(agencyId: number, request: ReviewRequest): Observable<AgencyReview> {
    return this.http.post<AgencyReview>(`${this.apiUrl}/${agencyId}/reviews`, request);
  }

  updateMine(agencyId: number, request: ReviewRequest): Observable<AgencyReview> {
    return this.http.put<AgencyReview>(`${this.apiUrl}/${agencyId}/reviews/me`, request);
  }

  deleteMine(agencyId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${agencyId}/reviews/me`);
  }

  adminList(): Observable<AdminAgencyReview[]> {
    return this.http.get<AdminAgencyReview[]>(`${this.apiUrl}/admin/reviews`);
  }

  adminDelete(reviewId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/reviews/${reviewId}`);
  }
}
