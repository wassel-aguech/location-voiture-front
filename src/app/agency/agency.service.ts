import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { API_URL } from '../core/api.config';
import { Agency, AgencyRequest } from './agency.models';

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

  create(request: AgencyRequest): Observable<Agency> {
    return this.http.post<Agency>(this.apiUrl, request);
  }

  update(request: AgencyRequest): Observable<Agency> {
    return this.http.put<Agency>(`${this.apiUrl}/me`, request);
  }
}
