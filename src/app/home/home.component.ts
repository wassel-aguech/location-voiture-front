import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';

interface Vehicle {
  name: string;
  category: string;
  image: string;
  price: number;
  seats: number;
  transmission: string;
  fuel: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  readonly auth = inject(AuthService);

  mobileMenuOpen = false;
  searchSubmitted = false;

  constructor(private readonly router: Router) {
  }

  vehicles: Vehicle[] = [
    {
      name: 'Audi A5 Sportback',
      category: 'Premium',
      image: 'https://images.unsplash.com/photo-1616422285623-13ff0162193c?auto=format&fit=crop&w=900&q=85',
      price: 89,
      seats: 5,
      transmission: 'Automatique',
      fuel: 'Essence'
    },
    {
      name: 'Range Rover Evoque',
      category: 'SUV',
      image: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=900&q=85',
      price: 115,
      seats: 5,
      transmission: 'Automatique',
      fuel: 'Hybride'
    },
    {
      name: 'Mercedes-Benz C-Class',
      category: 'Berline',
      image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=85',
      price: 102,
      seats: 5,
      transmission: 'Automatique',
      fuel: 'Diesel'
    }
  ];

  dashboardLink(): string | null {
    const role = this.auth.currentUser()?.role;
    if (role === 'ADMIN') return '/admin';
    if (role === 'AGENCY') return '/agence';
    if (role === 'CLIENT') return '/client';
    return null;
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  logout(): void {
    this.auth.logout();
    this.mobileMenuOpen = false;
    this.router.navigate(['/']);
  }

  submitSearch(): void {
    this.searchSubmitted = true;
  }
}
