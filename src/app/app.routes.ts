import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { RechercheComponent } from './search/recherche.component';
import { ReservationComponent } from './reservation/reservation.component';
import { AuthComponent } from './auth/auth.component';
import { authGuard } from './auth/auth.guard';
import { roleGuard } from './auth/role.guard';
import { ClientDashboardComponent } from './client-dashboard/client-dashboard.component';
import { AgencyDashboardComponent } from './agency-dashboard/agency-dashboard.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'recherche', component: RechercheComponent },
  { path: 'reservation', component: ReservationComponent, canActivate: [authGuard] },
  { path: 'connexion', component: AuthComponent },
  { path: 'inscription', component: AuthComponent },
  {
    path: 'client',
    component: ClientDashboardComponent,
    canActivate: [authGuard, roleGuard(['CLIENT'])]
  },
  {
    path: 'agence',
    component: AgencyDashboardComponent,
    canActivate: [authGuard, roleGuard(['AGENCY'])]
  },
  { path: '**', redirectTo: '' }
];
