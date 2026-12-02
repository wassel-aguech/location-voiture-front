import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import {
  Vehicle,
  VehicleAvailability,
  VehicleBlock,
  VehicleBlockRequest,
  VehicleFilters,
  VehicleRequest,
  VehicleStatus
} from './vehicle.models';

@Injectable({ providedIn: 'root' })
export class VehicleService {
  private readonly apiUrl = `${API_URL}/vehicles`;

  constructor(private readonly http: HttpClient) {
  }

  search(filters: VehicleFilters): Observable<Vehicle[]> {
    let params = new HttpParams();
    if (filters.query) params = params.set('query', filters.query);
    if (filters.city) params = params.set('city', filters.city);
    if (filters.category) params = params.set('category', filters.category);
    if (filters.transmission) params = params.set('transmission', filters.transmission);
    if (filters.fuel) params = params.set('fuel', filters.fuel);
    if (filters.maxPrice) params = params.set('maxPrice', String(filters.maxPrice));
    if (filters.agencyId) params = params.set('agencyId', String(filters.agencyId));
    if (filters.startDate) params = params.set('startDate', filters.startDate);
    if (filters.endDate) params = params.set('endDate', filters.endDate);

    return this.http.get<Vehicle[]>(this.apiUrl, { params });
  }

  featured(limit = 6): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/featured`, {
      params: { limit: String(limit) }
    });
  }

  get(id: number): Observable<Vehicle> {
    return this.http.get<Vehicle>(`${this.apiUrl}/${id}`);
  }

  availability(id: number, from: string, to: string): Observable<VehicleAvailability> {
    return this.http.get<VehicleAvailability>(`${this.apiUrl}/${id}/availability`, {
      params: { from, to }
    });
  }

  blocks(vehicleId: number): Observable<VehicleBlock[]> {
    return this.http.get<VehicleBlock[]>(`${this.apiUrl}/${vehicleId}/blocks`);
  }

  createBlock(vehicleId: number, request: VehicleBlockRequest): Observable<VehicleBlock> {
    return this.http.post<VehicleBlock>(`${this.apiUrl}/${vehicleId}/blocks`, request);
  }

  deleteBlock(vehicleId: number, blockId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${vehicleId}/blocks/${blockId}`);
  }

  mine(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/mine`);
  }

  adminList(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/admin/all`);
  }

  create(request: VehicleRequest): Observable<Vehicle> {
    return this.http.post<Vehicle>(this.apiUrl, request);
  }

  update(id: number, request: VehicleRequest): Observable<Vehicle> {
    return this.http.put<Vehicle>(`${this.apiUrl}/${id}`, request);
  }

  updateStatus(id: number, status: VehicleStatus): Observable<Vehicle> {
    return this.http.patch<Vehicle>(`${this.apiUrl}/${id}/status`, {}, {
      params: { status }
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
