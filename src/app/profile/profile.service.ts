import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import { ChangePasswordRequest, UpdateProfileRequest, UserProfile } from './profile.models';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly apiUrl = `${API_URL}/users/me`;

  constructor(private readonly http: HttpClient) {
  }

  me(): Observable<UserProfile> {
    return this.http.get<UserProfile>(this.apiUrl);
  }

  update(request: UpdateProfileRequest): Observable<UserProfile> {
    return this.http.put<UserProfile>(this.apiUrl, request);
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/password`, request);
  }
}
