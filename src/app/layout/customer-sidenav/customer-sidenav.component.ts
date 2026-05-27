import { Component, Input, Output, EventEmitter, signal, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { CustomerDashboardService } from '../../services/customer-dashboard.service';

export interface CustomerSidenavItem {
  label: string;
  icon: string;
  route?: string | any[];
  badge?: number;
  children?: CustomerSidenavItem[];
  collapsed?: boolean;
  command?: () => void;
  active?: boolean;
}

@Component({
  selector: 'app-customer-sidenav',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  template: `
    <div class="w-64 bg-slate-900 text-white h-screen overflow-y-auto flex flex-col border-r border-slate-800">
      <!-- Header -->
      <div class="p-6">
        @if (dashboardService.activeBooking()) {
          @let booking = dashboardService.activeBooking();
          <!-- Active Stay Header -->
          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-900/40 border border-emerald-500/30">
                <mat-icon class="text-white text-xl">hotel</mat-icon>
              </div>
              <div class="min-w-0">
                <h2 class="font-black text-xs text-white truncate uppercase tracking-widest">{{ booking.hotelName }}</h2>
                <p class="text-[10px] text-emerald-400 font-black uppercase tracking-[0.2em] mt-0.5">Active Stay</p>
              </div>
            </div>
            
            <div class="bg-slate-800/40 rounded-2xl p-4 border border-slate-700/50 backdrop-blur-md">
              <div class="flex items-center gap-2 mb-2">
                <div class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                <p class="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Current Room</p>
              </div>
              <p class="text-base font-black text-white tracking-tight">{{ getBookingRoomLabel(booking) }}</p>
              <div class="mt-3 pt-3 border-t border-slate-700/50 flex justify-between items-center">
                <div class="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Status</div>
                <div class="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[8px] font-black uppercase tracking-widest border border-emerald-500/20">
                  {{ booking.status }}
                </div>
              </div>
            </div>
          </div>
        } @else {
          <!-- Default Dashboard Header -->
          <div class="flex items-center gap-3 mb-2">
            <div class="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-900/40 border border-blue-500/30">
              <mat-icon class="text-white text-xl">dashboard</mat-icon>
            </div>
            <div>
              <h2 class="font-black text-lg text-white tracking-tight">Guest Hub</h2>
              <p class="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">Customer Portal</p>
            </div>
          </div>
        }
      </div>

      <!-- Navigation Items -->
      <nav class="flex-1 px-4 pb-4">
        <div class="space-y-1">
          @for (item of sidenavItems; track item?.label || $index) {
            @if (item && item.children && item.children.length > 0) {
              <!-- Section Header -->
              <div class="pt-6 pb-2 px-4">
                <h3 class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">
                  {{ item?.label }}
                </h3>
              </div>
                
              <div class="space-y-1">
                @for (subitem of item?.children || []; track subitem?.label || $index) {
                  @if (subitem) {
                    @if (subitem.route) {
                      <a
                        [routerLink]="subitem.route"
                        routerLinkActive="active-link"
                        [routerLinkActiveOptions]="{ exact: true }"
                        class="flex items-center justify-start gap-3 px-4 py-3 rounded-2xl hover:bg-slate-800/50 transition-all duration-300 text-slate-400 hover:text-white text-sm font-bold group border border-transparent hover:border-slate-700/50"
                      >
                        <mat-icon class="text-xl group-hover:text-white transition-colors">{{ subitem.icon }}</mat-icon>
                        <span class="flex-1">{{ subitem.label }}</span>
                        @if (subitem.badge && subitem.badge > 0) {
                          <span class="bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-blue-900/40">
                            {{ subitem.badge }}
                          </span>
                        }
                      </a>
                    } @else if (subitem.command) {
                      <button
                        (click)="subitem.command()"
                        [class.active-link]="subitem.active"
                        class="w-full flex items-center justify-start gap-3 px-4 py-3 rounded-2xl hover:bg-slate-800/50 transition-all duration-300 text-slate-400 hover:text-white text-sm font-bold group text-left border border-transparent hover:border-slate-700/50 bg-transparent"
                      >
                        <mat-icon class="text-xl group-hover:text-white transition-colors">{{ subitem.icon }}</mat-icon>
                        <span class="flex-1">{{ subitem.label }}</span>
                        @if (subitem.badge && subitem.badge > 0) {
                          <span class="bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-blue-900/40">
                            {{ subitem.badge }}
                          </span>
                        }
                      </button>
                    }

                    <!-- Level 3 Nesting (Children of subitems) -->
                    @if (subitem.children && subitem.children.length > 0) {
                      <div class="ml-4 pl-4 border-l border-slate-800 space-y-1 mt-1 mb-2">
                        @for (child of subitem.children; track child?.label || $index) {
                          @if (child.route) {
                            <a
                              [routerLink]="child.route"
                              routerLinkActive="text-blue-500 bg-blue-500/5"
                              [routerLinkActiveOptions]="{ exact: true }"
                              class="flex items-center justify-start gap-3 px-4 py-2 rounded-xl hover:bg-slate-800/30 transition-all duration-300 text-slate-500 hover:text-slate-300 text-xs font-bold"
                            >
                              <mat-icon class="text-lg">{{ child.icon }}</mat-icon>
                              <span>{{ child.label }}</span>
                            </a>
                          } @else if (child.command) {
                            <button
                              (click)="child.command()"
                              [class.active-subitem]="child.active"
                              class="w-full flex items-center justify-start gap-3 px-4 py-2 rounded-xl hover:bg-slate-800/30 transition-all duration-300 text-slate-500 hover:text-slate-300 text-xs font-bold text-left bg-transparent"
                            >
                              <mat-icon class="text-lg">{{ child.icon }}</mat-icon>
                              <span>{{ child.label }}</span>
                            </button>
                          }
                        }
                      </div>
                    }
                  }
                }
              </div>
            } @else if (item) {
              <!-- Regular Menu Item -->
              @if (item.route) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="active-link"
                  [routerLinkActiveOptions]="{ exact: true }"
                  class="flex items-center justify-start gap-3 px-4 py-3 rounded-2xl hover:bg-slate-800/50 transition-all duration-300 relative group text-slate-400 hover:text-white font-bold border border-transparent hover:border-slate-700/50"
                >
                  <mat-icon class="text-xl group-hover:text-white transition-colors">{{ item.icon }}</mat-icon>
                  <span class="flex-1">{{ item.label }}</span>
                  @if (item.badge && item.badge > 0) {
                    <span class="bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-blue-900/40">
                      {{ item.badge }}
                    </span>
                  }
                </a>
              } @else if (item.command) {
                <button
                  (click)="item.command()"
                  [class.active-link]="item.active"
                  class="w-full flex items-center justify-start gap-3 px-4 py-3 rounded-2xl hover:bg-slate-800/50 transition-all duration-300 relative group text-slate-400 hover:text-white font-bold border border-transparent hover:border-slate-700/50 bg-transparent text-left"
                >
                  <mat-icon class="text-xl group-hover:text-white transition-colors">{{ item.icon }}</mat-icon>
                  <span class="flex-1">{{ item.label }}</span>
                  @if (item.badge && item.badge > 0) {
                    <span class="bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-blue-900/40">
                      {{ item.badge }}
                    </span>
                  }
                </button>
              }
            }
          }
        </div>
      </nav>

      <!-- User Info & Logout -->
      <div class="p-4 bg-slate-900/80 backdrop-blur-xl border-t border-slate-800">
        <div class="flex items-center gap-3 px-4 py-3 mb-4 bg-slate-800/40 rounded-2xl border border-slate-700/50">
          <div class="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg border border-white/10">
            <span class="text-white font-black text-sm">{{ getCurrentUserInitial() }}</span>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-black truncate text-white uppercase tracking-tight">{{ getCurrentUserName() }}</p>
            <p class="text-[9px] text-slate-500 truncate uppercase font-black tracking-widest">Premium Guest</p>
          </div>
        </div>

        <button
          (click)="onLogout()"
          class="w-full flex items-center gap-3 px-4 py-3 text-slate-500 hover:text-red-400 hover:bg-red-500/5 rounded-2xl transition-all duration-300 text-xs font-black uppercase tracking-widest group"
        >
          <mat-icon class="text-lg group-hover:text-red-400">logout</mat-icon>
          <span>Logout Session</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 16rem; /* 64 * 0.25rem = 16rem = w-64 */
      flex-shrink: 0;
      height: 100vh;
      position: sticky;
      top: 0;
    }

    .active-link {
      @apply bg-blue-600 text-white shadow-lg shadow-blue-900/20;
    }

    .active-link mat-icon {
      @apply text-white;
    }

    .active-subitem {
      @apply text-blue-400 bg-blue-500/5;
    }

    mat-icon {
      @apply text-slate-500 transition-colors;
    }

    button {
      @apply justify-start !important;
    }
  `]
})
export class CustomerSidenavComponent {
  @Input() sidenavItems: CustomerSidenavItem[] = [];
  @Output() logout = new EventEmitter<void>();

  public dashboardService = inject(CustomerDashboardService);

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  getCurrentUserName(): string {
    return this.authService.getCurrentUser()?.name || 'Guest User';
  }

  getCurrentUserInitial(): string {
    const name = this.authService.getCurrentUser()?.name || 'G';
    return name.charAt(0).toUpperCase();
  }

  getBookingRoomLabel(booking: any): string {
    const roomNumber = booking?.room?.roomNumber || booking?.roomNumber;
    return roomNumber ? `Room ${roomNumber}` : 'Hotel Stay';
  }

  onLogout(): void {
    this.authService.logout();
    this.logout.emit();
    this.router.navigate(['/']);
  }
}
