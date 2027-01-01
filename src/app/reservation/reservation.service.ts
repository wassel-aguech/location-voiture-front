import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import { CreateReservationRequest, Reservation, ReservationStatus } from './reservation.models';

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly apiUrl = `${API_URL}/reservations`;

  constructor(private readonly http: HttpClient) {
  }

  create(request: CreateReservationRequest): Observable<Reservation> {
    return this.http.post<Reservation>(this.apiUrl, request);
  }

  mine(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.apiUrl}/me`);
  }

  agency(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.apiUrl}/agency`);
  }

  adminAll(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.apiUrl}/admin/all`);
  }

  get(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.apiUrl}/${id}`);
  }

  updateStatus(id: number, status: ReservationStatus): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.apiUrl}/${id}/status`, {}, {
      params: { status }
    });
  }

  cancelByAgency(id: number, reason: string): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.apiUrl}/${id}/agency-cancel`, { reason });
  }

  cancel(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.apiUrl}/${id}/cancel`, {});
  }
}
