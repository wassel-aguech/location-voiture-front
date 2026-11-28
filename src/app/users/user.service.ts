import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { UserRole } from '../auth/auth.models';
import { API_URL } from '../core/api.config';
import { UserProfile } from '../profile/profile.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly apiUrl = `${API_URL}/users`;

  constructor(private readonly http: HttpClient) {
  }

  list(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(this.apiUrl);
  }

  updateRole(id: number, role: UserRole): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.apiUrl}/${id}/role`, { role });
  }
}
