import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { CustomerDashboardService } from '../../../services/customer-dashboard.service';

@Component({
  selector: 'app-customer-overview',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule],
  template: `
    <div class="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <!-- Header -->
      <div>
        <h1 class="text-3xl font-black text-slate-900 tracking-tight">Guest Overview</h1>
        <p class="text-slate-500 mt-2 font-medium">Welcome back! Here's what's happening with your account.</p>
      </div>

      <!-- Quick Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <!-- Hotels Card -->
        <div 
          routerLink="/customer-dashboard/hotels"
          class="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-blue-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <mat-icon class="text-2xl">hotel</mat-icon>
            </div>
            @if (dashboardService.hotelBadge() > 0) {
              <span class="bg-blue-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg shadow-blue-900/40 animate-pulse">
                {{ dashboardService.hotelBadge() }} ACTIVE
              </span>
            }
          </div>
          <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">Hotel Stays</h3>
          <p class="text-slate-500 text-sm mt-1">Manage your bookings and in-stay services.</p>
        </div>

        <!-- Food Card -->
        <div 
          routerLink="/customer-dashboard/food"
          class="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-orange-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition-colors">
              <mat-icon class="text-2xl">restaurant</mat-icon>
            </div>
            @if (dashboardService.foodBadge() > 0) {
              <span class="bg-orange-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg shadow-orange-900/40">
                {{ dashboardService.foodBadge() }} PENDING
              </span>
            }
          </div>
          <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">Food Orders</h3>
          <p class="text-slate-500 text-sm mt-1">Track your restaurant and room service orders.</p>
        </div>

        <!-- Shopping Card -->
        <div 
          routerLink="/customer-dashboard/shopping"
          class="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-emerald-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <mat-icon class="text-2xl">shopping_bag</mat-icon>
            </div>
            @if (dashboardService.shoppingBadge() > 0) {
              <span class="bg-emerald-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg shadow-emerald-900/40">
                {{ dashboardService.shoppingBadge() }} ACTIVE
              </span>
            }
          </div>
          <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">Shopping</h3>
          <p class="text-slate-500 text-sm mt-1">View your marketplace purchases and deliveries.</p>
        </div>

        <!-- Tours Card -->
        <div 
          routerLink="/customer-dashboard/tours"
          class="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-purple-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="w-14 h-14 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <mat-icon class="text-2xl">explore</mat-icon>
            </div>
            @if (dashboardService.toursBadge() > 0) {
              <span class="bg-purple-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg shadow-purple-900/40">
                {{ dashboardService.toursBadge() }} BOOKED
              </span>
            }
          </div>
          <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">Experiences</h3>
          <p class="text-slate-500 text-sm mt-1">Explore your upcoming tours and adventures.</p>
        </div>

        <!-- Services Card -->
        <div 
          routerLink="/customer-dashboard/services"
          class="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-indigo-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <mat-icon class="text-2xl">spa</mat-icon>
            </div>
            @if (dashboardService.servicesBadge() > 0) {
              <span class="bg-indigo-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg shadow-indigo-900/40">
                {{ dashboardService.servicesBadge() }} SCHEDULED
              </span>
            }
          </div>
          <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">Services</h3>
          <p class="text-slate-500 text-sm mt-1">Manage spa, gym, and other amenity bookings.</p>
        </div>

        <!-- Profile Card -->
        <div 
          routerLink="/customer-dashboard/profile"
          class="bg-slate-900 p-6 rounded-3xl shadow-xl shadow-slate-900/20 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="w-14 h-14 bg-slate-800 text-white rounded-2xl flex items-center justify-center group-hover:bg-blue-600 transition-colors">
              <mat-icon class="text-2xl">account_circle</mat-icon>
            </div>
          </div>
          <h3 class="text-lg font-black text-white uppercase tracking-tight">Account Settings</h3>
          <p class="text-slate-400 text-sm mt-1">Update your preferences and payment methods.</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class CustomerOverviewComponent implements OnInit {
  public dashboardService = inject(CustomerDashboardService);

  ngOnInit(): void {
    this.dashboardService.pageTitle.set('Guest Overview');
    this.dashboardService.resetSidenav();
    this.dashboardService.refreshBadges();
  }
}
