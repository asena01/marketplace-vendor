import { Injectable, signal, computed, inject, EventEmitter, effect } from '@angular/core';
import { Router } from '@angular/router';
import { CustomerSidenavItem } from '../layout/customer-sidenav/customer-sidenav.component';
import { CustomerService } from './customer.service';
import { ChatRealtimeService, ChatRealtimeEvent } from './chat-realtime.service';

@Injectable({
  providedIn: 'root'
})
export class CustomerDashboardService {
  private customerService = inject(CustomerService);
  private chatService = inject(ChatRealtimeService);
  
  // Events
  stayMenuAction = new EventEmitter<{ action: string, bookingId?: string }>();

  private router = inject(Router);
  hotelBadge = signal(0);
  foodBadge = signal(0);
  shoppingBadge = signal(0);
  toursBadge = signal(0);
  servicesBadge = signal(0);
  chatBadge = signal(0);
  pageTitle = signal('Guest Hub');

  // Menu State
  activeStayMenuItem = signal<string | null>(null);
  isStayMenuMode = signal(false);

  // Main dashboard items (default)
  private defaultSidenavItems = computed<CustomerSidenavItem[]>(() => {
    const booking = this.activeBooking();
    const unreadCount = this.chatBadge();
    const isActive = (item: string) => this.activeStayMenuItem() === item && this.isStayMenuMode();

    const staySubMenu: CustomerSidenavItem[] = booking ? [
      { 
        label: 'Restaurant / Menu', 
        icon: 'restaurant', 
        command: () => this.triggerStayAction('restaurant', booking._id),
        active: isActive('restaurant')
      },
      { 
        label: 'Room Orders', 
        icon: 'receipt_long', 
        command: () => this.triggerStayAction('orders', booking._id),
        active: isActive('orders')
      },
      { 
        label: 'Hotel Services', 
        icon: 'support_agent', 
        command: () => this.triggerStayAction('service', booking._id),
        active: isActive('service')
      },
      { 
        label: 'Wellness & Spa', 
        icon: 'spa', 
        command: () => this.triggerStayAction('spa', booking._id),
        active: isActive('spa')
      },
      { 
        label: 'Airport Shuttle', 
        icon: 'airport_shuttle', 
        command: () => this.triggerStayAction('shuttle', booking._id),
        active: isActive('shuttle')
      },
      { 
        label: 'Smart Key', 
        icon: 'vpn_key', 
        command: () => this.triggerStayAction('smart-key', booking._id),
        active: isActive('smart-key')
      },
      { 
        label: 'Chat Front Desk', 
        icon: 'chat', 
        command: () => this.triggerStayAction('chat', booking._id),
        active: isActive('chat'),
        badge: unreadCount
      },
      {
        label: 'Back to My Stays',
        icon: 'arrow_back',
        command: () => this.triggerStayAction('back-to-list', booking._id)
      }
    ] : [];

    return [
      { label: 'Overview', icon: 'dashboard', route: '/customer-dashboard/overview' },
      { label: 'Guest Services', icon: 'room_service', children: [
        { 
          label: 'My Stays', 
          icon: 'hotel', 
          route: booking ? undefined : '/customer-dashboard/hotels',
          badge: this.hotelBadge(),
          children: staySubMenu.length > 0 ? staySubMenu : undefined
        }
      ]},
      { label: 'Account', icon: 'person_outline', children: [
        { label: 'Profile Settings', icon: 'person', route: '/customer-dashboard/profile' },
        { label: 'Help & Support', icon: 'help_outline', route: '/customer-dashboard/support' }
      ]}
    ];
  });

  activeBooking = signal<any | null>(null);

  // Active items being displayed
  sidenavItems = computed(() => this.defaultSidenavItems());

  private chatDisconnect: (() => void) | null = null;

  constructor() {
    this.refreshBadges();
    this.setupChatStream();
  }


  refreshBadges(): void {
    this.loadHotelCount();
    this.loadFoodCount();
    this.loadShoppingCount();
    this.loadServicesCount();
    this.loadToursCount();
    this.loadChatsCount();
  }

  private setupChatStream(): void {
    const userId = localStorage.getItem('userId');
    if (!userId) return;

    this.chatDisconnect = this.chatService.connectCustomer(userId, (event: ChatRealtimeEvent) => {
      if (event.vendorType === 'hotel') this.loadChatsCount();
    });
  }

  private loadHotelCount(): void {
    this.customerService.getMyHotelBookings().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const bookings = Array.isArray(res.data) ? res.data : [];
          const active = bookings.filter(b => ['confirmed', 'checked-in', 'pending'].includes(b.status));
          this.hotelBadge.set(active.length);
          
          // Auto-detect active booking for header/sidenav if not already set
          if (!this.activeBooking()) {
            const currentStay = bookings.find(b => b.status === 'checked-in') || bookings.find(b => b.status === 'confirmed');
            if (currentStay) {
              this.activeBooking.set(currentStay);
            }
          }
        }
      }
    });
  }

  private loadFoodCount(): void {
    this.customerService.getFoodOrders().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const active = Array.isArray(res.data) ? res.data.filter(o => !['delivered', 'cancelled', 'completed'].includes(o.status)) : [];
          this.foodBadge.set(active.length);
        }
      }
    });
  }

  private loadShoppingCount(): void {
    this.customerService.getShoppingOrders().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const active = Array.isArray(res.data) ? res.data.filter(o => o.status !== 'delivered' && o.status !== 'cancelled') : [];
          this.shoppingBadge.set(active.length);
        }
      }
    });
  }

  private loadServicesCount(): void {
    this.customerService.getServiceBookings().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const active = Array.isArray(res.data) ? res.data.filter(b => !['cancelled', 'completed'].includes(b.status)) : [];
          this.servicesBadge.set(active.length);
        }
      }
    });
  }

  private loadToursCount(): void {
    this.customerService.getMyTourBookings().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const active = Array.isArray(res.data) ? res.data.filter(b => !['cancelled', 'completed'].includes(b.status)) : [];
          this.toursBadge.set(active.length);
        }
      }
    });
  }

  private loadChatsCount(): void {
    this.customerService.getVendorChats().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const active = Array.isArray(res.data) ? res.data.filter(c => c.vendorType === 'hotel') : [];
          this.chatBadge.set(active.reduce((t, c) => t + (c.unreadForCustomer || 0), 0));
        }
      }
    });
  }

  resetSidenav(): void {
    this.activeBooking.set(null);
    this.activeStayMenuItem.set(null);
    this.isStayMenuMode.set(false);
  }

  triggerStayAction(action: string, bookingId?: string): void {
    const id = bookingId || this.activeBooking()?._id;
    if (!id) return;

    if (this.router.url.includes('/customer-dashboard/hotels')) {
      // Already on hotels page, just emit event
      this.stayMenuAction.emit({ action, bookingId: id });
    } else {
      // On another page, store pending action and navigate
      sessionStorage.setItem('pendingHotelStay', JSON.stringify({ 
        bookingId: id, 
        stayMenuItem: action 
      }));
      this.router.navigate(['/customer-dashboard/hotels']);
    }
  }
  
  cleanup(): void {
    this.chatDisconnect?.();
  }
}
