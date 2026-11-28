import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { readErrorMessage } from '../core/api.config';
import { ProfileService } from './profile.service';
import { UserProfile } from './profile.models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  readonly auth: AuthService;

  profile: UserProfile | null = null;
  loading = true;
  loadError = '';

  profileForm = { fullName: '', phone: '' };
  savingProfile = false;
  profileError = '';
  profileSuccess = '';

  passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
  savingPassword = false;
  passwordError = '';
  passwordSuccess = '';

  constructor(
    private readonly profileService: ProfileService,
    private readonly router: Router,
    auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.auth = auth;
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadProfile();
    }
  }

  saveProfile(): void {
    if (this.savingProfile) {
      return;
    }
    this.profileError = '';
    this.profileSuccess = '';

    if (this.profileForm.fullName.trim().length < 2) {
      this.profileError = 'Le nom complet doit contenir au moins 2 caractères.';
      return;
    }

    this.savingProfile = true;
    this.profileService.update({
      fullName: this.profileForm.fullName.trim(),
      phone: this.profileForm.phone.trim()
    }).subscribe({
      next: profile => {
        this.savingProfile = false;
        this.profile = profile;
        this.profileForm = { fullName: profile.fullName, phone: profile.phone ?? '' };
        this.auth.updateCurrentUser({ fullName: profile.fullName });
        this.profileSuccess = 'Vos informations ont bien été mises à jour.';
      },
      error: error => {
        this.savingProfile = false;
        this.profileError = readErrorMessage(error, 'Impossible de mettre à jour votre profil.');
      }
    });
  }

  changePassword(): void {
    if (this.savingPassword) {
      return;
    }
    this.passwordError = '';
    this.passwordSuccess = '';

    if (this.passwordForm.newPassword.length < 6) {
      this.passwordError = 'Le nouveau mot de passe doit contenir au moins 6 caractères.';
      return;
    }
    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
      this.passwordError = 'Les deux mots de passe ne correspondent pas.';
      return;
    }

    this.savingPassword = true;
    this.profileService.changePassword({
      currentPassword: this.passwordForm.currentPassword,
      newPassword: this.passwordForm.newPassword
    }).subscribe({
      next: () => {
        this.savingPassword = false;
        this.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
        this.passwordSuccess = 'Votre mot de passe a été modifié.';
      },
      error: error => {
        this.savingPassword = false;
        this.passwordError = readErrorMessage(error, 'Impossible de modifier votre mot de passe.');
      }
    });
  }

  dashboardLink(): string {
    const role = this.auth.currentUser()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    return '/';
  }

  roleLabel(): string {
    const role = this.profile?.role;
    if (role === 'ADMIN') return 'Administrateur';
    if (role === 'AGENCY') return 'Agence';
    return 'Client';
  }

  initials(): string {
    const name = this.profile?.fullName ?? '';
    const initials = name.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join('');
    return initials || 'D';
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }

  private loadProfile(): void {
    this.loading = true;
    this.loadError = '';
    this.profileService.me().subscribe({
      next: profile => {
        this.profile = profile;
        this.profileForm = { fullName: profile.fullName, phone: profile.phone ?? '' };
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.loadError = readErrorMessage(error, 'Impossible de charger votre profil.');
      }
    });
  }
}
