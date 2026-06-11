import { Component, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { CustomerDashboardService } from '../../services/customer-dashboard.service';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-food-order-timer',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule],
  template: `
    @if (authService.isCustomer() && activeOrders().length > 0) {
      <div class="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 items-end pointer-events-none">
        @for (order of activeOrders(); track (order._id || order.id || $index)) {
          <div 
            [routerLink]="[order.targetRoute || '/customer-dashboard/food']"
            class="pointer-events-auto bg-white rounded-2xl shadow-2xl border-2 border-orange-600 p-4 flex items-center gap-4 animate-fade-in hover:scale-105 transition-all cursor-pointer group min-w-[300px]"
          >
            <!-- Countdown Circle -->
            <div class="relative w-14 h-14 flex-shrink-0">
              <svg viewBox="0 0 36 36" class="w-14 h-14 -rotate-90">
                <!-- Track -->
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#fed7aa"
                  stroke-width="3.5"
                />
                <!-- Progress arc -->
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#ea580c"
                  stroke-width="3.5"
                  stroke-linecap="round"
                  [attr.stroke-dasharray]="getProgress(order.status) + ', 100'"
                  class="transition-all duration-1000"
                />
              </svg>
              <!-- Center content -->
              <div class="absolute inset-0 flex flex-col items-center justify-center rotate-0">
                @if (getRemainingMinutes(order); as mins) {
                  <span class="text-[11px] font-black text-orange-700 leading-none tabular-nums">{{ mins }}</span>
                  <span class="text-[7px] font-black uppercase text-orange-400 leading-none">min</span>
                } @else {
                  <mat-icon class="text-orange-600 text-base !text-[18px]">{{ getStatusIcon(order.status) }}</mat-icon>
                }
              </div>
              <div class="absolute -top-1 -right-1 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex justify-between items-start mb-0.5">
                <p class="text-[10px] font-black uppercase tracking-widest text-orange-600">{{ order.orderType || 'Live Order Tracking' }}</p>
                <span class="text-[9px] font-mono text-slate-400">#{{ (order._id || order.id || '').slice(-6) }}</span>
              </div>
              <h4 class="text-sm font-black text-slate-900 truncate mb-0.5">
                {{ order.vendorName || order.restaurantName || 'Order Update' }}
              </h4>
              <p class="text-xs font-bold text-slate-500 mb-1">
                {{ getStatusText(order.status) }}
              </p>
              
              @if (getRemainingTime(order)) {
                <span class="text-xs font-black text-orange-600 tabular-nums">{{ getRemainingTime(order) }}</span>
              } @else {
                <p class="text-xs font-medium text-slate-500 italic">Processing...</p>
              }
            </div>

            <!-- Arrow -->
            <div class="ml-2 text-slate-300 group-hover:text-orange-600 transition-colors">
              <mat-icon>chevron_right</mat-icon>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class FoodOrderTimerComponent {
  private dashboardService = inject(CustomerDashboardService);
  public authService = inject(AuthService);
  
  activeOrders = this.dashboardService.activeFoodOrders;
  currentTime = this.dashboardService.currentTime;

  constructor() {
    console.log('[DEBUG_LOG] FoodOrderTimerComponent initialized');
    effect(() => {
      console.log('[DEBUG_LOG] Active orders changed:', this.activeOrders());
    });
  }

  getStatusIcon(status: string): string {
    const s = status.toLowerCase().replace(/_/g, '-');
    switch (s) {
      case 'preparing': return 'local_fire_department';
      case 'ready': return 'restaurant';
      case 'dispatched':
      case 'on-the-way':
      case 'on_the_way': return 'delivery_dining';
      case 'confirmed': return 'check_circle';
      case 'pending': return 'hourglass_top';
      default: return 'shopping_bag';
    }
  }

  getStatusText(status: string): string {
    const s = status.toLowerCase().replace(/_/g, ' ');
    switch (s) {
      case 'pending': return 'Order Placed';
      case 'confirmed': return 'Confirmed';
      case 'preparing': return 'Chef is preparing...';
      case 'ready': return 'Order is ready!';
      case 'dispatched':
      case 'on the way': return 'Out for delivery';
      default: return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
    }
  }

  getRemainingMinutes(order: any): number | null {
    let targetTime = 0;
    if (order.estimatedDeliveryTime) {
      targetTime = new Date(order.estimatedDeliveryTime).getTime();
    } else if (order.estimatedDelivery && order.createdAt) {
      targetTime = new Date(order.createdAt).getTime() + (order.estimatedDelivery * 60000);
    }
    if (!targetTime) return null;
    const diff = targetTime - this.currentTime();
    if (diff <= 0) return null;
    return Math.ceil(diff / 60000);
  }

  getRemainingTime(order: any): string {
    let targetTime = 0;
    
    if (order.estimatedDeliveryTime) {
      targetTime = new Date(order.estimatedDeliveryTime).getTime();
    } else if (order.estimatedDelivery && order.createdAt) {
      // estimatedDelivery is typically minutes from creation
      targetTime = new Date(order.createdAt).getTime() + (order.estimatedDelivery * 60000);
    }

    if (!targetTime) return '';

    const diff = targetTime - this.currentTime();
    if (diff <= 0) return 'Soon';

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  getProgress(status: string): number {
    const levels: { [key: string]: number } = {
      pending: 10,
      confirmed: 25,
      preparing: 50,
      ready: 75,
      dispatched: 85,
      on_the_way: 90,
      delivered: 100
    };
    return levels[status] || 0;
  }
}
