import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { RechercheComponent } from './search/recherche.component';
import { ReservationComponent } from './reservation/reservation.component';
import { VehicleDetailComponent } from './vehicle-detail/vehicle-detail.component';
import { ProfileComponent } from './profile/profile.component';
import { AgencyListComponent } from './agencies/agency-list.component';
import { AgencyDetailComponent } from './agencies/agency-detail.component';
import { AuthComponent } from './auth/auth.component';
import { authGuard } from './auth/auth.guard';
import { roleGuard } from './auth/role.guard';
import { ClientDashboardComponent } from './client-dashboard/client-dashboard.component';
import { AgencyDashboardComponent } from './agency-dashboard/agency-dashboard.component';
import { AdminDashboardComponent } from './admin/admin-dashboard.component';
import { LegalComponent } from './legal/legal.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'recherche', component: RechercheComponent },
  { path: 'vehicule/:id', component: VehicleDetailComponent },
  { path: 'agences', component: AgencyListComponent },
  { path: 'agences/:id', component: AgencyDetailComponent },
  { path: 'reservation', component: ReservationComponent, canActivate: [authGuard] },
  { path: 'connexion', component: AuthComponent },
  { path: 'inscription', component: AuthComponent },
  { path: 'confidentialite', component: LegalComponent, data: { kind: 'privacy' } },
  { path: 'conditions', component: LegalComponent, data: { kind: 'terms' } },
  { path: 'profil', component: ProfileComponent, canActivate: [authGuard] },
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
  {
    path: 'admin',
    component: AdminDashboardComponent,
    canActivate: [authGuard, roleGuard(['ADMIN'])]
  },
  { path: '**', redirectTo: '' }
];
