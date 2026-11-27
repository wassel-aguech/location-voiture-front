import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { UserRole } from './auth.models';

export const roleGuard = (roles: UserRole[]): CanActivateFn => () => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const authService = inject(AuthService);
  const router = inject(Router);
  const currentRole = authService.currentUser()?.role;

  if (currentRole && roles.includes(currentRole)) {
    return true;
  }

  return router.createUrlTree(['/']);
};
