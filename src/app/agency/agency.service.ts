import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { API_URL } from '../core/api.config';
import { Agency, AgencyRequest, AgencyStatus } from './agency.models';

@Injectable({ providedIn: 'root' })
export class AgencyService {
  private readonly apiUrl = `${API_URL}/agencies`;

  constructor(private readonly http: HttpClient) {
  }

  getMine(): Observable<Agency | null> {
    return this.http.get<Agency>(`${this.apiUrl}/me`).pipe(
      catchError(error => error.status === 404 ? of(null) : throwError(() => error))
    );
  }

  list(query?: string, city?: string): Observable<Agency[]> {
    return this.http.get<Agency[]>(this.apiUrl, {
      params: {
        ...(query ? { query } : {}),
        ...(city ? { city } : {})
      }
    });
  }

  get(id: number): Observable<Agency> {
    return this.http.get<Agency>(`${this.apiUrl}/${id}`);
  }

  create(request: AgencyRequest): Observable<Agency> {
    return this.http.post<Agency>(this.apiUrl, request);
  }

  update(request: AgencyRequest): Observable<Agency> {
    return this.http.put<Agency>(`${this.apiUrl}/me`, request);
  }

  adminList(): Observable<Agency[]> {
    return this.http.get<Agency[]>(`${this.apiUrl}/admin/all`);
  }

  updateStatus(id: number, status: AgencyStatus): Observable<Agency> {
    return this.http.patch<Agency>(`${this.apiUrl}/${id}/status`, {}, {
      params: { status }
    });
  }
}
