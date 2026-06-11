import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { CustomerDashboardService } from '../../services/customer-dashboard.service';

@Component({
  selector: 'app-customer-headernav',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  template: `
    <header class="bg-white border-b border-slate-200 px-4 md:px-8 py-3 flex items-center justify-between sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/80">
      <!-- Left: Mobile Menu Toggle & Title -->
      <div class="flex items-center gap-4">
        <button 
          (click)="toggleMenu.emit()" 
          class="p-2 -ml-2 text-slate-500 hover:text-slate-900 md:hidden transition-colors"
        >
          <mat-icon>menu</mat-icon>
        </button>
        
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-blue-600 rounded-xl flex md:hidden items-center justify-center shadow-lg shadow-blue-900/20 border border-blue-500/30">
            <mat-icon class="text-white text-lg">dashboard</mat-icon>
          </div>
          <div>
            <h2 class="text-lg font-black text-slate-900 tracking-tight uppercase leading-none">{{ dashboardService.pageTitle() }}</h2>
            <p class="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em] mt-1 hidden sm:block">Guest Hub Dashboard</p>
          </div>
        </div>
      </div>

      <!-- Center: Search (Desktop & Tablet) -->
      <div class="hidden md:flex flex-1 max-w-md mx-4 lg:mx-8">
        <div class="flex items-center w-full group bg-slate-50 border border-slate-200 rounded-2xl focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:border-blue-500 focus-within:bg-white transition-all shadow-inner px-4">
          <mat-icon class="text-slate-400 group-focus-within:text-blue-600 transition-colors pointer-events-none">search</mat-icon>
          <input 
            type="text" 
            placeholder="Search bookings, hotel services, room types..." 
            class="flex-1 bg-transparent border-none focus:ring-0 py-2.5 pl-3 pr-2 text-sm font-medium text-slate-900 placeholder-slate-400"
          >
          <div class="hidden lg:flex items-center pointer-events-none">
            <kbd class="inline-flex items-center px-2 py-0.5 rounded border border-slate-200 bg-white text-[10px] font-black text-slate-400">
              ⌘K
            </kbd>
          </div>
        </div>
      </div>

      <!-- Right: Actions & Profile -->
      <div class="flex items-center gap-2 md:gap-4">
        <!-- Marketplace Quick Link -->
        <a 
          routerLink="/hotels"
          class="hidden sm:flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all font-bold text-xs uppercase tracking-widest group"
        >
          <mat-icon class="text-lg group-hover:scale-110 transition-transform">shopping_cart</mat-icon>
          <span>Marketplace</span>
        </a>

        <!-- Notifications -->
        <button class="p-2.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all relative group border border-transparent hover:border-blue-100">
          <mat-icon>notifications</mat-icon>
          @if (dashboardService.chatBadge() > 0) {
            <span class="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-600 rounded-full border-2 border-white animate-pulse shadow-sm shadow-red-900/40"></span>
          }
        </button>

        <!-- Profile Summary -->
        <div class="flex items-center gap-3 pl-2 md:pl-4 border-l border-slate-100 ml-1">
          <div class="hidden xl:block text-right">
            <p class="text-xs font-black text-slate-900 truncate uppercase tracking-tight">{{ authService.getCurrentUser()?.name }}</p>
            <p class="text-[9px] text-blue-600 font-black uppercase tracking-widest">Verified Guest</p>
          </div>
          
          <button 
            routerLink="/customer-dashboard/profile"
            class="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 hover:-translate-y-0.5 transition-all duration-300 group"
          >
            <span class="text-slate-700 font-black text-xs group-hover:text-blue-600 transition-colors">{{ getUserInitial() }}</span>
          </button>
        </div>
      </div>
    </header>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    header {
      height: 64px;
    }
  `]
})
export class CustomerHeadernavComponent {
  @Output() toggleMenu = new EventEmitter<void>();

  authService = inject(AuthService);
  dashboardService = inject(CustomerDashboardService);

  getUserInitial(): string {
    const user = this.authService.getCurrentUser();
    return user?.name?.charAt(0).toUpperCase() || 'G';
  }
}
