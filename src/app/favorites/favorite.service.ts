import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api.config';
import { FavoriteEntry } from './favorite.models';

@Injectable({ providedIn: 'root' })
export class FavoriteService {
  private readonly apiUrl = `${API_URL}/users/me/favorites`;
  private readonly idsState = signal<ReadonlySet<number>>(new Set<number>());
  readonly ids = this.idsState.asReadonly();

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService
  ) {
  }

  list(): Observable<FavoriteEntry[]> {
    return this.http.get<FavoriteEntry[]>(this.apiUrl);
  }

  load(): void {
    if (this.auth.currentUser()?.role !== 'CLIENT') {
      this.clear();
      return;
    }
    this.list().subscribe({
      next: entries => this.sync(entries),
      error: () => {
      }
    });
  }

  sync(entries: FavoriteEntry[]): void {
    this.idsState.set(new Set(entries.map(entry => entry.vehicleId)));
  }

  isFavorite(vehicleId: number): boolean {
    return this.idsState().has(vehicleId);
  }

  toggle(vehicleId: number): void {
    if (this.auth.currentUser()?.role !== 'CLIENT') {
      return;
    }

    const wasFavorite = this.isFavorite(vehicleId);
    this.setFavorite(vehicleId, !wasFavorite);

    const onError = () => this.setFavorite(vehicleId, wasFavorite);
    if (wasFavorite) {
      this.http.delete<void>(`${this.apiUrl}/${vehicleId}`).subscribe({ error: onError });
    } else {
      this.http.post<FavoriteEntry>(`${this.apiUrl}/${vehicleId}`, {}).subscribe({ error: onError });
    }
  }

  clear(): void {
    this.idsState.set(new Set<number>());
  }

  private setFavorite(vehicleId: number, favorite: boolean): void {
    const next = new Set(this.idsState());
    if (favorite) {
      next.add(vehicleId);
    } else {
      next.delete(vehicleId);
    }
    this.idsState.set(next);
  }
}
