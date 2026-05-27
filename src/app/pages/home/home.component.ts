import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthModalService } from '../../services/auth-modal.service';
import { AuthService } from '../../services/auth.service';
import { MARKETPLACE_SERVICES } from '../../shared/data/marketplace-data';
import { Service } from '../../shared/models/marketplace.model';

interface HotelFeature {
  icon: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent {
  services: Service[] = MARKETPLACE_SERVICES;

  constructor(
    public authModalService: AuthModalService,
    public authService: AuthService
  ) {}

  isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  hotelService = this.services.find(s => s.id === 'hotels');

  hotelFeatures: HotelFeature[] = [
    {
      icon: 'star_rate',
      title: 'Top Rated Hotels',
      description: 'Hand-picked accommodations with verified guest reviews'
    },
    {
      icon: 'local_offer',
      title: 'Best Deals',
      description: 'Exclusive rates and special offers on premium properties'
    },
    {
      icon: 'verified_user',
      title: 'Secure Booking',
      description: 'Safe and transparent booking process with buyer protection'
    },
    {
      icon: 'support_agent',
      title: '24/7 Support',
      description: 'Round-the-clock customer support for your peace of mind'
    }
  ];

  // Legacy data - commented out for hotel-focused version
  // mainServices = [
  //   this.services.find(s => s.id === 'services'),
  // ].filter(s => s !== undefined) as Service[];

  // specializedServices = this.services.filter(s => s.id !== 'services' && s.id !== 'delivery');
}
