import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css'
})
export class AuthComponent {
  isRegister = false;
  loading = false;
  errorMessage = '';
  fullName = '';
  email = '';
  password = '';
  accountType: 'CLIENT' | 'AGENCY' = 'CLIENT';
  private returnUrl = '/';

  constructor(
    route: ActivatedRoute,
    private readonly router: Router,
    private readonly authService: AuthService
  ) {
    route.url.subscribe(url => this.isRegister = url[0]?.path === 'inscription');
    route.queryParamMap.subscribe(params => this.returnUrl = params.get('returnUrl') || '/');
  }

  submit(): void {
    if (this.loading) return;

    this.loading = true;
    this.errorMessage = '';

    const request = this.isRegister
      ? this.authService.register({
          fullName: this.fullName,
          email: this.email,
          password: this.password,
          role: this.accountType
        })
      : this.authService.login({
          email: this.email,
          password: this.password
        });

    request.subscribe({
      next: () => {
        this.loading = false;
        const role = this.authService.currentUser()?.role;
        const fallback = role === 'AGENCY' ? '/agence' : role === 'CLIENT' ? '/client' : role === 'ADMIN' ? '/admin' : '/';
        const target = this.returnUrl && this.returnUrl !== '/' ? this.returnUrl : fallback;
        this.router.navigateByUrl(target);
      },
      error: (error: HttpErrorResponse) => {
        this.loading = false;
        this.errorMessage = this.messageFor(error);
      }
    });
  }

  private messageFor(error: HttpErrorResponse): string {
    switch (error.status) {
      case 400:
        return error.error?.message || 'Les informations saisies sont invalides.';
      case 401:
        return 'Email ou mot de passe incorrect.';
      case 409:
        return 'Cette adresse email est déjà utilisée.';
      case 503:
        return 'Le service d’authentification est indisponible. Vérifiez Eureka et auth-service.';
      case 0:
        return 'Le serveur est inaccessible. Vérifiez le backend et l’API Gateway.';
      default:
        return error.error?.message || 'Une erreur est survenue. Réessayez dans un instant.';
    }
  }
}
