import { Component, OnInit, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { CustomerDashboardService } from '../../../services/customer-dashboard.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-customer-overview',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule],
  template: `
    <div class="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <!-- Personalized Greeting -->
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 class="text-3xl font-black text-slate-900 tracking-tight">
            Welcome back, {{ userName() }}!
          </h1>
          <p class="text-slate-500 mt-2 font-medium">Here's a quick look at your upcoming stays and activity.</p>
        </div>
        <div class="flex items-center gap-3">
          <button routerLink="/hotels" class="px-6 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition shadow-lg shadow-blue-200 text-sm">
            Book New Stay
          </button>
          <button routerLink="/customer-dashboard/profile" class="p-3 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-50 transition shadow-sm">
            <mat-icon>settings</mat-icon>
          </button>
        </div>
      </div>

      <!-- Upcoming Activity / Featured Stay -->
      @if (dashboardService.activeBooking()) {
        @let booking = dashboardService.activeBooking();
        <div class="relative overflow-hidden bg-slate-900 rounded-[32px] p-8 text-white shadow-2xl shadow-slate-200">
          <!-- Background Decoration -->
          <div class="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
          <div class="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -ml-32 -mb-32"></div>

          <div class="relative z-10 flex flex-col lg:flex-row gap-8 items-center lg:items-stretch">
            <div class="w-full lg:w-72 h-48 lg:h-auto rounded-2xl overflow-hidden shadow-2xl">
              <img 
                [src]="booking.hotel?.photos?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=800'" 
                class="w-full h-full object-cover"
                alt="Hotel Photo"
              />
            </div>
            
            <div class="flex-1 space-y-6">
              <div class="flex flex-wrap items-center gap-3">
                <span class="px-3 py-1 bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full">
                  Upcoming Stay
                </span>
                <span class="px-3 py-1 bg-white/10 text-white/80 text-[10px] font-black uppercase tracking-widest rounded-full backdrop-blur-sm">
                  Ref: {{ booking._id.slice(-8).toUpperCase() }}
                </span>
              </div>

              <div>
                <h2 class="text-3xl font-black">{{ booking.hotel?.name || 'Your Stay' }}</h2>
                <p class="text-slate-400 font-medium mt-1 flex items-center gap-2">
                  <mat-icon class="text-sm">location_on</mat-icon>
                  {{ booking.hotel?.location || 'Location details in My Stays' }}
                </p>
              </div>

              <div class="grid grid-cols-2 md:grid-cols-3 gap-6 pt-4 border-t border-white/10">
                <div>
                  <p class="text-[10px] font-black text-slate-500 uppercase tracking-widest">Check-In</p>
                  <p class="text-lg font-bold mt-1">{{ booking.checkIn | date:'mediumDate' }}</p>
                </div>
                <div>
                  <p class="text-[10px] font-black text-slate-500 uppercase tracking-widest">Room Type</p>
                  <p class="text-lg font-bold mt-1">{{ booking.roomType || 'Standard Room' }}</p>
                </div>
                <div class="col-span-2 md:col-span-1">
                  <button (click)="dashboardService.triggerStayAction('restaurant')" class="w-full h-full bg-white text-slate-900 rounded-2xl font-black py-4 hover:bg-blue-50 transition active:scale-95 shadow-lg">
                    Manage Stay
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Categories Grid -->
      <div class="space-y-6">
        <h3 class="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Your Hotel Services</h3>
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
                <span class="bg-blue-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg shadow-blue-900/40">
                  {{ dashboardService.hotelBadge() }}
                </span>
              }
            </div>
            <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">My Bookings</h3>
            <p class="text-slate-500 text-sm mt-1">Manage your hotel stays, check-ins, and room details.</p>
          </div>

          <!-- Commented out other services for now to focus on Hotel -->
          <!-- 
          <div 
            routerLink="/customer-dashboard/food"
            class="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-orange-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
          >
            ...
          </div>
          -->

          <!-- Profile / Settings Card -->
          <div 
            routerLink="/customer-dashboard/profile"
            class="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-slate-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
          >
            <div class="flex items-center justify-between mb-4">
              <div class="w-14 h-14 bg-slate-50 text-slate-600 rounded-2xl flex items-center justify-center group-hover:bg-slate-900 group-hover:text-white transition-colors">
                <mat-icon class="text-2xl">person</mat-icon>
              </div>
            </div>
            <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">Profile Settings</h3>
            <p class="text-slate-500 text-sm mt-1">Update your personal info and preferences.</p>
          </div>

          <!-- Help / Support Card -->
          <div 
            class="bg-slate-50 p-6 rounded-3xl border-2 border-dashed border-slate-200 hover:border-blue-600 hover:bg-white hover:shadow-xl transition-all duration-300 cursor-pointer group"
          >
            <div class="flex items-center justify-between mb-4">
              <div class="w-14 h-14 bg-white text-slate-400 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors shadow-sm">
                <mat-icon class="text-2xl">help_outline</mat-icon>
              </div>
            </div>
            <h3 class="text-lg font-black text-slate-900 uppercase tracking-tight">Need Help?</h3>
            <p class="text-slate-500 text-sm mt-1">Contact hotel concierge or support.</p>
          </div>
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
  private authService = inject(AuthService);

  userName = computed(() => {
    const user = this.authService.getCurrentUser();
    return user?.name?.split(' ')[0] || 'Guest';
  });

  ngOnInit(): void {
    this.dashboardService.pageTitle.set('Guest Overview');
    this.dashboardService.resetSidenav();
    this.dashboardService.refreshBadges();
  }
}
