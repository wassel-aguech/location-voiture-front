import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../core/api.config';
import { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${API_URL}/auth`;
  private readonly tokenKey = 'driveo_token';
  private readonly userKey = 'driveo_user';

  readonly currentUser = signal<AuthUser | null>(null);
  readonly isAuthenticated = signal(false);

  constructor(
    private readonly http: HttpClient,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.restoreSession();
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, request).pipe(
      tap(response => this.saveSession(response))
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, request).pipe(
      tap(response => this.saveSession(response))
    );
  }

  me(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.apiUrl}/me`);
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
    }
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
  }

  getToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem(this.tokenKey);
  }

  hasRole(role: AuthUser['role']): boolean {
    return this.currentUser()?.role === role;
  }

  updateCurrentUser(partial: Partial<AuthUser>): void {
    const current = this.currentUser();
    if (!current) {
      return;
    }
    const updated = { ...current, ...partial };
    this.currentUser.set(updated);
    if (isPlatformBrowser(this.platformId)) {
      const token = localStorage.getItem(this.tokenKey);
      if (token) {
        localStorage.setItem(this.userKey, JSON.stringify({ ...updated, token }));
      }
    }
  }

  private saveSession(response: AuthResponse): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(this.tokenKey, response.token);
      localStorage.setItem(this.userKey, JSON.stringify(response));
    }
    this.applyUser(response);
  }

  private applyUser(user: AuthUser): void {
    this.currentUser.set(user);
    this.isAuthenticated.set(true);
  }

  private restoreSession(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const token = localStorage.getItem(this.tokenKey);
    const userJson = localStorage.getItem(this.userKey);
    if (!token || !userJson) return;

    try {
      const response = JSON.parse(userJson) as AuthResponse;
      if (this.isTokenExpired(token)) {
        this.logout();
        return;
      }
      this.applyUser(response);
      this.refreshProfile();
    } catch {
      this.logout();
    }
  }

  private refreshProfile(): void {
    this.me().subscribe({
      next: profile => {
        const token = localStorage.getItem(this.tokenKey);
        if (token) {
          localStorage.setItem(this.userKey, JSON.stringify({ ...profile, token }));
        }
        this.applyUser(profile);
      },
      error: error => {
        if (error.status === 401 || error.status === 403) {
          this.logout();
        }
      }
    });
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }
}
