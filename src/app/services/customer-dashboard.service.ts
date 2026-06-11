import { Injectable, signal, computed, inject, EventEmitter, effect } from '@angular/core';
import { Router } from '@angular/router';
import { CustomerSidenavItem } from '../layout/customer-sidenav/customer-sidenav.component';
import { CustomerService } from './customer.service';
import { AuthService } from './auth.service';
import { ChatRealtimeService, ChatRealtimeEvent } from './chat-realtime.service';
import { TrackingRealtimeService, OrderUpdateEvent } from './tracking-realtime.service';

@Injectable({
  providedIn: 'root'
})
export class CustomerDashboardService {
  private customerService = inject(CustomerService);
  private authService = inject(AuthService);
  private chatService = inject(ChatRealtimeService);
  private trackingService = inject(TrackingRealtimeService);
  
  // Events
  stayMenuAction = new EventEmitter<{ action: string, bookingId?: string }>();
  orderUpdated = new EventEmitter<OrderUpdateEvent>();

  private router = inject(Router);
  hotelBadge = signal(0);
  foodBadge = signal(0);
  shoppingBadge = signal(0);
  toursBadge = signal(0);
  servicesBadge = signal(0);
  chatBadge = signal(0);
  pageTitle = signal('Guest Hub');

  // Active Food Orders Tracking
  private marketplaceOrders = signal<any[]>([]);
  private hotelRoomServiceOrders = signal<any[]>([]);
  activeFoodOrders = computed(() => [...this.marketplaceOrders(), ...this.hotelRoomServiceOrders()]);

  currentTime = signal(Date.now());
  private timerInterval?: any;
  private trackingDisconnect: (() => void) | null = null;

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
        label: 'Bar & Beverage Menu', 
        icon: 'local_bar', 
        command: () => this.triggerStayAction('bar', booking._id),
        active: isActive('bar')
      },
      { 
        label: 'Airport Transfer Service', 
        icon: 'airport_shuttle', 
        command: () => this.triggerStayAction('shuttle', booking._id),
        active: isActive('shuttle')
      },
      { 
        label: 'Chat with Front Desk', 
        icon: 'chat', 
        command: () => this.triggerStayAction('chat', booking._id),
        active: isActive('chat'),
        badge: unreadCount
      },
      { 
        label: 'Mobile Room Key', 
        icon: 'vpn_key', 
        command: () => this.triggerStayAction('smart-key', booking._id),
        active: isActive('smart-key')
      },
      { 
        label: 'Track Room Service Orders', 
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
        label: 'Profile Settings',
        icon: 'person',
        command: () => this.triggerStayAction('profile', booking._id),
        active: isActive('profile')
      },
      {
        label: 'Back to my stay',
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
        { label: 'Profile Settings', icon: 'person', route: '/customer-dashboard/profile' }
      ]}
    ];
  });

  activeBooking = signal<any | null>(null);

  // Active items being displayed
  sidenavItems = computed(() => this.defaultSidenavItems());

  private chatDisconnect: (() => void) | null = null;
  private isRefreshing = false;

  constructor() {
    // React to auth state changes to manage tracking and data lifecycle
    effect(() => {
      const isAuth = this.authService.isAuthenticated();
      const isCustomer = this.authService.isCustomer();

      if (isAuth && isCustomer) {
        console.log('[DEBUG_LOG] CustomerDashboardService: Customer authenticated, starting streams');
        this.refreshBadges();
        this.setupChatStream();
        this.setupTrackingStream();
      } else {
        console.log('[DEBUG_LOG] CustomerDashboardService: Not a customer or not authenticated, cleaning up');
        this.cleanup();
        this.clearData();
      }
    });
    this.startGlobalTimer();
  }

  private clearData(): void {
    this.hotelBadge.set(0);
    this.foodBadge.set(0);
    this.shoppingBadge.set(0);
    this.toursBadge.set(0);
    this.servicesBadge.set(0);
    this.chatBadge.set(0);
    this.marketplaceOrders.set([]);
    this.hotelRoomServiceOrders.set([]);
    this.activeBooking.set(null);
  }

  cleanup(): void {
    if (this.chatDisconnect) {
      this.chatDisconnect();
      this.chatDisconnect = null;
    }
    if (this.trackingDisconnect) {
      this.trackingDisconnect();
      this.trackingDisconnect = null;
    }
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private startGlobalTimer(): void {
    this.timerInterval = setInterval(() => {
      this.currentTime.set(Date.now());
    }, 1000);
  }

  private setupTrackingStream(): void {
    if (this.trackingDisconnect) return;

    const userId = localStorage.getItem('userId');
    if (!userId) return;

    this.trackingDisconnect = this.trackingService.connectCustomer(userId, (event: OrderUpdateEvent) => {
      // Emit event for components to listen
      this.orderUpdated.emit(event);

      // Refresh both food and hotel counts as the order could be from either
      // this.loadFoodCount();
      this.loadHotelCount();
    });
  }


  refreshBadges(): void {
    if (!this.authService.isCustomer()) return;
    if (this.isRefreshing) return;
    
    this.isRefreshing = true;
    this.setupTrackingStream(); 
    this.loadHotelCount();
    this.loadChatsCount();
    
    // Reset refreshing flag after a short delay to prevent thrashing
    setTimeout(() => this.isRefreshing = false, 1000);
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
          
          // Extract active room service orders
          const activeRoomOrders: any[] = [];
          bookings.forEach(booking => {
            if (booking.roomServiceOrders && Array.isArray(booking.roomServiceOrders)) {
              booking.roomServiceOrders.forEach((order: any) => {
                if (!['delivered', 'cancelled', 'completed'].includes(order.status)) {
                  activeRoomOrders.push({
                    ...order,
                    orderType: 'Room Service',
                    targetRoute: '/customer-dashboard/hotels',
                    vendorName: booking.hotelName || booking.hotel?.name || 'Hotel Service'
                  });
                }
              });
            }
          });
          this.hotelRoomServiceOrders.set(activeRoomOrders);
          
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
    const userId = localStorage.getItem('userId');
    console.log('[DEBUG_LOG] loadFoodCount called for userId:', userId);
    this.customerService.getFoodOrders().subscribe({
      next: (res) => {
        console.log('[DEBUG_LOG] getFoodOrders response:', res);
        if (res.success && res.data) {
          const allOrders = Array.isArray(res.data) ? res.data : [];
          const active = allOrders.filter(o => !['delivered', 'cancelled', 'completed'].includes(o.status));
          const processed = active.map(o => ({
            ...o,
            orderType: 'Marketplace Food',
            targetRoute: '/customer-dashboard/food'
          }));
          console.log('[DEBUG_LOG] Active food orders found:', processed.length, processed);
          this.foodBadge.set(processed.length);
          this.marketplaceOrders.set(processed);
        }
      },
      error: (err) => console.error('[DEBUG_LOG] getFoodOrders error:', err)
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
}
