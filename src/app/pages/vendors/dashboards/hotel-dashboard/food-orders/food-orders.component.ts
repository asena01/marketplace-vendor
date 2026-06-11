import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelService } from '../../../../../services/hotel.service';
import { TrackingRealtimeService } from '../../../../../services/tracking-realtime.service';
import { ToastService } from '../../../../../services/toast.service';

interface FoodOrder {
  _id?: string;
  orderId: string;
  roomNumber: string;
  guestName: string;
  items: string[];
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'en-route' | 'delivered' | 'cancelled';
  category: string;
  assignedStaff?: string;
  orderTime: string;
  estimatedDeliveryTime?: string;
  preparationTime?: number;
  readyAt?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  prepStartTime?: string;
  prepEndTime?: string;
  deliveryStartTime?: string;
  deliveryEndTime?: string;
  specialInstructions?: string;
}

interface StaffOption {
  _id?: string;
  name: string;
  position: string;
  department?: string;
}

interface LinkedTask {
  _id?: string;
  sourceType?: string;
  sourceId?: string;
  status?: string;
  assignedStaff?: { _id?: string; name?: string } | string;
}

@Component({
  selector: 'app-hotel-food-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-8 space-y-6">
      <!-- Header -->
      <div class="flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-bold text-slate-900">🍽️ Restaurant Orders</h1>
          <p class="text-slate-600 mt-1">Manage guest restaurant orders and room service deliveries</p>
        </div>
        <button
          (click)="refreshOrders()"
          class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition"
        >
          🔄 Refresh Orders
        </button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-orange-500">
          <p class="text-slate-600 text-sm font-medium mb-1">Total Orders</p>
          <p class="text-2xl font-bold text-slate-900">{{ foodOrders().length }}</p>
        </div>

        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-yellow-500">
          <p class="text-slate-600 text-sm font-medium mb-1">Pending</p>
          <p class="text-2xl font-bold text-yellow-600">{{ getPendingCount() }}</p>
        </div>

        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-blue-500">
          <p class="text-slate-600 text-sm font-medium mb-1">Preparing</p>
          <p class="text-2xl font-bold text-blue-600">{{ getPreparingCount() }}</p>
        </div>

        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-emerald-500">
          <p class="text-slate-600 text-sm font-medium mb-1">Ready</p>
          <p class="text-2xl font-bold text-emerald-600">{{ getReadyCount() }}</p>
        </div>

        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-purple-500">
          <p class="text-slate-600 text-sm font-medium mb-1">Revenue</p>
          <p class="text-2xl font-bold text-purple-600">₦{{ getTotalRevenue() | number }}</p>
        </div>
      </div>

      <!-- Filters & Search -->
      <div class="bg-white rounded-lg p-6 shadow-md space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-2">Search</label>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (change)="filterOrders()"
              placeholder="Search room or guest name..."
              class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-2">Status</label>
            <select
              [(ngModel)]="selectedStatus"
              (change)="filterOrders()"
              class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="pending">🟡 Pending</option>
              <option value="confirmed">🔵 Confirmed</option>
              <option value="preparing">👨‍🍳 Preparing</option>
              <option value="ready">✅ Ready</option>
              <option value="en-route">🚚 En Route</option>
              <option value="delivered">🏁 Delivered</option>
              <option value="cancelled">❌ Cancelled</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-2">Category</label>
            <select
              [(ngModel)]="selectedCategory"
              (change)="filterOrders()"
              class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              <option value="breakfast">🥞 Breakfast</option>
              <option value="lunch">🍽️ Lunch</option>
              <option value="dinner">🍖 Dinner</option>
              <option value="beverages">☕ Beverages</option>
              <option value="desserts">🍰 Desserts</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-2">Sort By</label>
            <select
              [(ngModel)]="sortBy"
              (change)="filterOrders()"
              class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="time-desc">Latest First</option>
              <option value="time-asc">Oldest First</option>
              <option value="price-high">Highest Price</option>
              <option value="price-low">Lowest Price</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Loading & Error States -->
      @if (isLoading()) {
        <div class="bg-blue-50 border border-blue-300 text-blue-700 px-4 py-3 rounded-lg">
          <p class="font-semibold">Loading restaurant orders...</p>
        </div>
      }

      @if (errorMessage()) {
        <div class="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg">
          <p class="font-semibold">{{ errorMessage() }}</p>
        </div>
      }

      <!-- Orders Table -->
      <div class="bg-white rounded-lg shadow-md overflow-hidden">
        <table class="w-full">
          <thead class="bg-slate-100 border-b border-slate-200">
            <tr>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Order ID</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Room</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Guest</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Items</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Status</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Task Assignment</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Amount</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Deadline</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Time</th>
              <th class="px-6 py-3 text-left text-sm font-semibold text-slate-900">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            @if (filteredOrders().length === 0) {
              <tr>
                <td colspan="10" class="px-6 py-8 text-center text-slate-500">
                  <p class="font-medium">No food orders found</p>
                  <p class="text-sm mt-1">Orders will appear here when guests place food service requests</p>
                </td>
              </tr>
            } @else {
              @for (order of paginatedOrders(); track order._id) {
                <tr class="hover:bg-slate-50 transition">
                  <td class="px-6 py-4 text-sm font-medium text-slate-900">{{ order.orderId }}</td>
                  <td class="px-6 py-4 text-sm text-slate-700 font-medium">{{ order.roomNumber }}</td>
                  <td class="px-6 py-4 text-sm text-slate-700">{{ order.guestName }}</td>
                  <td class="px-6 py-4 text-sm text-slate-600">
                    <div class="flex flex-wrap gap-1">
                      @for (item of order.items.slice(0, 2); track item) {
                        <span class="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs">{{ item }}</span>
                      }
                      @if (order.items.length > 2) {
                        <span class="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs">+{{ order.items.length - 2 }}</span>
                      }
                    </div>
                  </td>
                  <td class="px-6 py-4 text-sm">
                    <span [class]="getStatusBadgeClass(order.status)">
                      {{ getStatusIcon(order.status) }} {{ order.status | titlecase }}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-sm">
                    <div class="space-y-2">
                      <select
                        [ngModel]="linkedTaskAssignedStaffId(order)"
                        (ngModelChange)="assignOrderTask(order, $event)"
                        class="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Assign delivery</option>
                        @for (staff of assignableStaff(); track staff?._id || $index) {
                          <option [value]="staff?._id">{{ staff?.name }} · {{ formatRole(staff?.position || 'Staff') }}</option>
                        }
                      </select>
                      @if (linkedTask(order)) {
                        <span class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                          [ngClass]="{
                            'bg-slate-100 text-slate-700': linkedTask(order)?.status === 'open' || linkedTask(order)?.status === 'assigned',
                            'bg-amber-100 text-amber-700': linkedTask(order)?.status === 'in-progress',
                            'bg-emerald-100 text-emerald-700': linkedTask(order)?.status === 'completed'
                          }"
                        >
                          Task {{ formatRole(linkedTask(order)?.status || 'assigned') }}
                        </span>
                      }
                    </div>
                  </td>
                  <td class="px-6 py-4 text-sm font-semibold text-slate-900">₦{{ order.totalPrice | number }}</td>
                  <td class="px-6 py-4 text-sm">
                    <span [class]="getRemainingTimeColor(order)">
                      {{ getRemainingTime(order) || 'Ready' }}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-sm text-slate-600">{{ formatTime(order.orderTime) }}</td>
                  <td class="px-6 py-4 text-sm space-x-2">
                    <button
                      (click)="viewDetails(order)"
                      class="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition text-xs font-medium"
                    >
                      View
                    </button>
                    @if (order.status === 'pending') {
                      <button
                        (click)="updateStatus(order, 'confirmed')"
                        class="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition text-xs font-medium"
                      >
                        Confirm
                      </button>
                    }
                    @if (order.status === 'confirmed') {
                      <button
                        (click)="updateStatus(order, 'preparing')"
                        class="px-3 py-1 bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200 transition text-xs font-medium"
                      >
                        Start
                      </button>
                    }
                    @if (order.status === 'preparing') {
                      <button
                        (click)="updateStatus(order, 'ready')"
                        class="px-3 py-1 bg-emerald-100 text-emerald-700 rounded hover:bg-emerald-200 transition text-xs font-medium"
                      >
                        Ready
                      </button>
                    }
                    @if (order.status === 'ready') {
                      <button
                        (click)="updateStatus(order, 'en-route')"
                        class="px-3 py-1 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 transition text-xs font-medium"
                      >
                        Dispatch
                      </button>
                    }
                    @if (order.status === 'en-route') {
                      <button
                        (click)="updateStatus(order, 'delivered')"
                        class="px-3 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition text-xs font-medium"
                      >
                        Deliver
                      </button>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
        @if (totalPages() > 1) {
          <div class="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
            <p class="text-sm text-slate-500">
              Showing {{ pageStartIndex() + 1 }}-{{ pageEndIndex() }} of {{ filteredOrders().length }} orders
            </p>
            <div class="flex items-center gap-2">
              <button
                (click)="goToPage(currentPage - 1)"
                [disabled]="currentPage === 1"
                class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-100"
              >
                Previous
              </button>
              <span class="text-sm font-medium text-slate-700">Page {{ currentPage }} of {{ totalPages() }}</span>
              <button
                (click)="goToPage(currentPage + 1)"
                [disabled]="currentPage === totalPages()"
                class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-100"
              >
                Next
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Order Details Modal (simplified) -->
      @if (selectedOrder()) {
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-96 overflow-y-auto">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-xl font-bold text-slate-900">Order Details: {{ selectedOrder()?.orderId }}</h2>
              <button
                (click)="selectedOrder.set(null)"
                class="text-slate-600 hover:text-slate-900 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            @if (selectedOrder()) {
              <div class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label class="text-sm font-semibold text-slate-700">Room</label>
                    <p class="text-slate-900">{{ selectedOrder()?.roomNumber }}</p>
                  </div>
                  <div>
                    <label class="text-sm font-semibold text-slate-700">Guest</label>
                    <p class="text-slate-900">{{ selectedOrder()?.guestName }}</p>
                  </div>
                  <div>
                    <label class="text-sm font-semibold text-slate-700">Status</label>
                    <p class="text-slate-900">{{ selectedOrder()?.status | titlecase }}</p>
                  </div>
                  <div>
                    <label class="text-sm font-semibold text-slate-700">Total Amount</label>
                    <p class="text-slate-900 font-bold">₦{{ selectedOrder()?.totalPrice | number }}</p>
                  </div>
                </div>

                <div>
                  <label class="text-sm font-semibold text-slate-700">Items</label>
                  <ul class="space-y-2 mt-2">
                    @for (item of selectedOrder()?.items; track item) {
                      <li class="text-slate-700 flex items-center gap-2">
                        <span class="text-emerald-600">✓</span> {{ item }}
                      </li>
                    }
                  </ul>
                </div>

                @if (selectedOrder()?.specialInstructions) {
                  <div>
                    <label class="text-sm font-semibold text-slate-700">Special Instructions</label>
                    <p class="text-slate-700 mt-1">{{ selectedOrder()?.specialInstructions }}</p>
                  </div>
                }

                <div class="flex gap-3 justify-end pt-4">
                  <button
                    (click)="selectedOrder.set(null)"
                    class="px-4 py-2 bg-slate-200 text-slate-900 rounded-lg font-medium hover:bg-slate-300 transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: []
})
export class HotelFoodOrdersComponent implements OnInit, OnDestroy {
  private readonly fetchLimit = 500;
  isLoading = signal(false);
  errorMessage = signal('');
  searchQuery = signal('');
  selectedStatus = signal('');
  selectedCategory = signal('');
  sortBy = signal('time-desc');
  selectedOrder = signal<FoodOrder | null>(null);

  foodOrders = signal<FoodOrder[]>([]);
  filteredOrders = signal<FoodOrder[]>([]);
  deliveryStaff = signal<StaffOption[]>([]);
  linkedTasks = signal<LinkedTask[]>([]);
  currentPage = 1;
  readonly itemsPerPage = 10;
  private trackingSubscription?: () => void;
  currentTime = signal<number>(Date.now());
  private timerInterval?: any;

  constructor(
    private hotelService: HotelService,
    private trackingService: TrackingRealtimeService,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    this.loadFoodOrders();
    this.loadAssignableStaff();
    this.loadLinkedTasks();
    this.setupRealtimeTracking();
    this.startTimer();
  }

  ngOnDestroy(): void {
    if (this.trackingSubscription) {
      this.trackingSubscription();
    }
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  startTimer(): void {
    this.timerInterval = setInterval(() => {
      this.currentTime.set(Date.now());
    }, 1000);
  }

  getRemainingTime(order: FoodOrder): string {
    if (order.status === 'delivered' || order.status === 'cancelled') return '';
    
    const targetTime = order.estimatedDeliveryTime ? new Date(order.estimatedDeliveryTime).getTime() : 0;
    if (!targetTime) return '';

    const diff = targetTime - this.currentTime();
    if (diff <= 0) return 'OVERDUE';

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  }

  getRemainingTimeColor(order: FoodOrder): string {
    const targetTime = order.estimatedDeliveryTime ? new Date(order.estimatedDeliveryTime).getTime() : 0;
    if (!targetTime) return 'text-slate-600';

    const diff = targetTime - this.currentTime();
    if (diff <= 0) return 'text-red-600 font-black animate-pulse';
    if (diff < 300000) return 'text-orange-500 font-bold'; // 5 minutes
    return 'text-emerald-600 font-bold';
  }

  setupRealtimeTracking(): void {
    const hotelId = this.hotelService.hotelId;
    if (!hotelId) return;

    console.log('📡 Setting up real-time tracking for hotel:', hotelId);
    this.trackingSubscription = this.trackingService.connectVendor(hotelId, (event) => {
      console.log('🔄 Order update received (Hotel):', event);
      
      // Check if we already have this order
      const existingOrder = this.foodOrders().find(o => o._id === event.orderId);
      
      if (existingOrder) {
        // Update existing order
        const updatedOrders = this.foodOrders().map(o => 
          o._id === event.orderId ? { 
            ...o, 
            status: event.status as any,
            readyAt: event.readyAt || (o as any).readyAt,
            dispatchedAt: event.dispatchedAt || (o as any).dispatchedAt,
            deliveredAt: event.deliveredAt || (o as any).deliveredAt
          } : o
        );
        this.foodOrders.set(updatedOrders);
        this.filterOrders();
        
        if (event.event === 'order-updated') {
          this.toastService.info(`Order #${event.orderId.slice(-8)} status updated to ${event.status}`);
        }
      } else {
        // It's a new order or we don't have it in the current list, refresh to be sure
        this.loadFoodOrders();
        this.toastService.success(`New order received!`);
      }
    });
  }

  loadFoodOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    // This screen does its own search/filter/sort/pagination on the client,
    // so it needs more than the backend default page size of 10.
    this.hotelService.getFoodOrders(1, this.fetchLimit).subscribe({
      next: (response: any) => {
        if (response.status === 'success' && Array.isArray(response.data)) {
          this.foodOrders.set(response.data);
          this.filterOrders();
          console.log('✅ Food orders loaded:', response.data);
        } else {
          this.foodOrders.set([]);
          this.filterOrders();
        }
        this.isLoading.set(false);
      },
      error: (error: any) => {
        console.error('Error loading food orders:', error);
        this.errorMessage.set('Failed to load food orders. Please try again.');
        this.isLoading.set(false);
      }
    });
  }

  filterOrders(): void {
    let filtered = this.foodOrders();

    if (this.searchQuery()) {
      const query = this.searchQuery().toLowerCase();
      filtered = filtered.filter(order =>
        order.roomNumber.toLowerCase().includes(query) ||
        order.guestName.toLowerCase().includes(query) ||
        order.orderId.toLowerCase().includes(query)
      );
    }

    if (this.selectedStatus()) {
      filtered = filtered.filter(order => order.status === this.selectedStatus());
    }

    if (this.selectedCategory()) {
      filtered = filtered.filter(order => order.category === this.selectedCategory());
    }

    // Sort
    filtered.sort((a, b) => {
      switch (this.sortBy()) {
        case 'time-desc':
          return new Date(b.orderTime).getTime() - new Date(a.orderTime).getTime();
        case 'time-asc':
          return new Date(a.orderTime).getTime() - new Date(b.orderTime).getTime();
        case 'price-high':
          return b.totalPrice - a.totalPrice;
        case 'price-low':
          return a.totalPrice - b.totalPrice;
        default:
          return 0;
      }
    });

    this.filteredOrders.set(filtered);
    this.currentPage = 1;
  }

  paginatedOrders(): FoodOrder[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredOrders().slice(start, start + this.itemsPerPage);
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredOrders().length / this.itemsPerPage));
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage = page;
  }

  pageStartIndex(): number {
    return (this.currentPage - 1) * this.itemsPerPage;
  }

  pageEndIndex(): number {
    return Math.min(this.pageStartIndex() + this.itemsPerPage, this.filteredOrders().length);
  }

  updateStatus(order: FoodOrder, newStatus: string): void {
    if (!order._id) return;

    this.hotelService.updateFoodOrderStatus(order._id, newStatus).subscribe({
      next: (response: any) => {
        if (response.status === 'success') {
          // Update local order
          const updatedOrders = this.foodOrders().map(o =>
            o._id === order._id ? { ...o, status: newStatus as any } : o
          );
          this.foodOrders.set(updatedOrders);
          this.filterOrders();
          this.loadLinkedTasks();
          console.log('✅ Order status updated to:', newStatus);
        }
      },
      error: (error: any) => {
        console.error('Error updating order status:', error);
        this.errorMessage.set('Failed to update order status');
      }
    });
  }

  viewDetails(order: FoodOrder): void {
    this.selectedOrder.set(order);
  }

  refreshOrders(): void {
    this.loadFoodOrders();
    this.loadLinkedTasks();
  }

  loadAssignableStaff(): void {
    this.hotelService.getStaff(1, 200, 'active').subscribe({
      next: (response: any) => {
        this.deliveryStaff.set(response.status === 'success' && Array.isArray(response.data) ? response.data : []);
      },
      error: () => this.deliveryStaff.set([])
    });
  }

  loadLinkedTasks(): void {
    this.hotelService.getRoomTasks(1, 200).subscribe({
      next: (response: any) => {
        const tasks = response.status === 'success' && Array.isArray(response.data) ? response.data : [];
        this.linkedTasks.set(tasks.filter((task: any) => task.sourceType === 'food-order'));
      },
      error: () => this.linkedTasks.set([])
    });
  }

  linkedTask(order: FoodOrder): LinkedTask | null {
    return this.linkedTasks().find((task) => task.sourceId === order._id) || null;
  }

  linkedTaskAssignedStaffId(order: FoodOrder): string {
    const task = this.linkedTask(order);
    const assigned = task?.assignedStaff;
    if (!assigned) return '';
    return typeof assigned === 'string' ? assigned : assigned._id || '';
  }

  assignableStaff(): StaffOption[] {
    return this.deliveryStaff().filter((staff) => {
      if (!staff) return false;
      return ['waiter', 'chef', 'bellboy', 'manager'].includes(staff.position || '') ||
             ['restaurant', 'kitchen'].includes(staff.department || '');
    });
  }

  assignOrderTask(order: FoodOrder, staffId: string): void {
    this.hotelService.upsertSourceTask({
      sourceType: 'food-order',
      sourceId: order._id,
      taskType: 'room-service-delivery',
      title: `Deliver order ${order.orderId} to room ${order.roomNumber}`,
      description: `Guest: ${order.guestName}. Items: ${order.items.join(', ')}`,
      priority: order.status === 'ready' ? 'high' : 'medium',
      assignedStaffId: staffId || undefined
    }).subscribe({
      next: () => this.loadLinkedTasks(),
      error: (error: any) => {
        console.error('Error assigning food order task:', error);
        this.errorMessage.set(error.error?.message || 'Failed to assign room service delivery task');
      }
    });
  }

  formatRole(value: string): string {
    return value.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
  }

  getPendingCount(): number {
    return this.foodOrders().filter(o => o.status === 'pending').length;
  }

  getPreparingCount(): number {
    return this.foodOrders().filter(o => o.status === 'preparing').length;
  }

  getReadyCount(): number {
    return this.foodOrders().filter(o => o.status === 'ready').length;
  }

  getTotalRevenue(): number {
    return this.foodOrders()
      .filter(o => o.status === 'delivered')
      .reduce((sum, o) => sum + o.totalPrice, 0);
  }

  getStatusIcon(status: string): string {
    const icons: { [key: string]: string } = {
      'pending': '🟡',
      'confirmed': '🔵',
      'preparing': '👨‍🍳',
      'ready': '✅',
      'en-route': '🚚',
      'delivered': '🏁',
      'cancelled': '❌'
    };
    return icons[status] || '•';
  }

  getStatusBadgeClass(status: string): string {
    const baseClass = 'px-3 py-1 rounded-full text-sm font-medium';
    const classes: { [key: string]: string } = {
      'pending': `${baseClass} bg-yellow-100 text-yellow-800`,
      'confirmed': `${baseClass} bg-blue-100 text-blue-800`,
      'preparing': `${baseClass} bg-orange-100 text-orange-800`,
      'ready': `${baseClass} bg-emerald-100 text-emerald-800`,
      'en-route': `${baseClass} bg-indigo-100 text-indigo-800`,
      'delivered': `${baseClass} bg-purple-100 text-purple-800`,
      'cancelled': `${baseClass} bg-red-100 text-red-800`
    };
    return classes[status] || baseClass;
  }

  formatTime(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'N/A';
    }
  }
}
