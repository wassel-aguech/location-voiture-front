import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import { AppNotification, UnreadCount } from './notification.models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly apiUrl = `${API_URL}/notifications`;

  constructor(private readonly http: HttpClient) {
  }

  mine(): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${this.apiUrl}/me`);
  }

  unreadCount(): Observable<UnreadCount> {
    return this.http.get<UnreadCount>(`${this.apiUrl}/me/unread-count`);
  }

  markRead(id: number): Observable<AppNotification> {
    return this.http.patch<AppNotification>(`${this.apiUrl}/${id}/read`, {});
  }

  markAllRead(): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/me/read-all`, {});
  }
}
