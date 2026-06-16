import { Component, OnDestroy, OnInit, signal, effect, computed, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HeaderComponent } from '../../components/header/header.component';
import { IdentityVerificationComponent } from '../customer/identity-verification/identity-verification.component';
import { MARKETPLACE_SERVICES } from '../../shared/data/marketplace-data';
import { CurrencyService } from '../../services/currency.service';
import { PaymentService } from '../../services/payment.service';
import { HotelService } from '../../services/hotel.service';
import { AuthService } from '../../services/auth.service';
import { AuthModalService } from '../../services/auth-modal.service';
import { ToastService } from '../../services/toast.service';
import { apiConfig } from '../../config/api-config';

interface Room {
  id: string;
  type: string;
  bedType: string;
  capacity: number;
  price: number;
  originalPrice: number;
  amenities: string[];
  maxGuests: number;
  rating: number;
  reviews: number;
  icon: string;
  images?: string[]; // Room photos/images
  status?: string;
}

interface RoomVariant {
  id: string; // Unique ID for this variant
  type: string;
  bedType: string;
  price: number;
  originalPrice: number;
  amenities: string[];
  maxGuests: number;
  rating: number;
  reviews: number;
  icon: string;
  images?: string[];
  availableCount: number; // How many of this exact variant are available
  roomIds: string[]; // IDs of actual room objects that match this variant
}

interface GroupedRoom {
  type: string;
  variants: RoomVariant[];
  availableCount: number;
}

interface Hotel {
  id: string;
  name: string;
  location: string;
  rating: number;
  reviews: number;
  icon?: string;
  type: string;
  price: number;
  rooms: Room[];
  amenities: string[];
  photos: Array<{ url: string; thumbnail: string; alt: string }> | string[]; // API images or fallback emojis
  discount?: number;
  description?: string;
  imageUrl?: string;
  thumbnail?: string;
  contactlessCheckInEnabled?: boolean; // Smart lock & contactless check-in feature
}

interface Booking {
  hotelId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  roomCount: number;
  totalPrice: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

interface FilterOptions {
  priceRange: [number, number];
  minRating: number;
  selectedAmenities: string[];
  selectedPropertyTypes: string[];
}

@Component({
  selector: 'app-hotels',
  standalone: true,
  imports: [CommonModule, HeaderComponent, FormsModule, HttpClientModule, IdentityVerificationComponent, MatIconModule],
  templateUrl: './hotels.component.html',
  styleUrl: './hotels.component.css'
})
export class HotelsComponent implements OnInit, OnDestroy {
  // Embedded mode for use within dashboard (hides header and navigation)
  @Input() embedded: boolean = false;

  hotelsService = MARKETPLACE_SERVICES.find(s => s.id === 'hotels')!;
  categories = this.hotelsService.categories || [];

  // Search & Filter Signals
  searchLocation = signal<string>('');
  checkInDate = signal<string>('');
  checkOutDate = signal<string>('');
  guests = signal<number>(1);
  rooms = signal<number>(1);
  showFilterSidebar = signal<boolean>(false);

  // Loading states
  isLoadingHotels = signal<boolean>(false);
  hotelError = signal<string>('');

  // Filter Signals
  priceRange = signal<[number, number]>([0, 500000]);
  minRating = signal<number>(0);
  selectedAmenities = signal<string[]>([]);
  selectedPropertyTypes = signal<string[]>([]);

  // Hotel List & State
  hotels = signal<Hotel[]>([]);
  expandedHotelIds = signal<Set<string>>(new Set());
  favorites = signal<Set<string>>(new Set());

  // Carousel State
  carouselIndices = signal<Map<string, number>>(new Map());
  roomImageIndices = signal<Map<string, number>>(new Map());

  // Room Group Pagination
  roomGroupPages = signal<Map<string, number>>(new Map()); // Key: ${hotelId}_${roomType}
  roomsPerPage = 5;

  // Booking Modal Signals
  showBookingForm = signal<boolean>(false);
  currentBookingStep = signal<number>(1);
  selectedHotel = signal<Hotel | null>(null);
  selectedRoom = signal<Room | null>(null);
  isLoadingBooking = signal<boolean>(false);
  bookingSuccess = signal<boolean>(false);
  bookingError = signal<string>('');

  // Pending booking for after login
  pendingRoomBooking = signal<{ room: Room; hotel: Hotel } | null>(null);

  // Date picker overlay for missing dates
  showDatePickerOverlay = signal<boolean>(false);
  pendingRoomForDates = signal<{ room: Room; hotel: Hotel } | null>(null);
  tempCheckInDate = signal<string>('');
  tempCheckOutDate = signal<string>('');

  // Booking form signals
  customerName = signal<string>('');
  customerEmail = signal<string>('');
  customerPhone = signal<string>('');
  specialRequests = signal<string>('');

  // Payment Signals
  selectedPaymentMethod = signal<string>('');
  isProcessingPayment = signal<boolean>(false);
  paymentError = signal<string>('');
  paymentSuccess = signal<boolean>(false);
  transactionId = signal<string>('');

  // Card Payment
  cardNumber = signal<string>('');
  cardholderName = signal<string>('');
  expiryMonth = signal<string>('');
  expiryYear = signal<string>('');
  cvv = signal<string>('');

  // Bank Transfer
  bankName = signal<string>('');
  accountNumber = signal<string>('');
  accountName = signal<string>('');
  bankCode = signal<string>('');

  // Mobile Money
  mobileMoneyProvider = signal<string>('');
  mobileMoneyPhone = signal<string>('');

  // Digital Wallet
  walletId = signal<string>('');

  // Review Modal
  showReviewModal = signal<boolean>(false);
  selectedHotelForReview = signal<Hotel | null>(null);

  // Auto-Confirmation Workflow
  showIdentityVerification = signal<boolean>(false);
  hotelAutoConfirmationEnabled = signal<boolean>(false);
  isCheckingAutoConfirmation = signal<boolean>(false);
  pendingIdentityBookingId = signal<string | null>(null);
  pendingIdentitySessionUrl = signal<string>('');
  pendingIdentitySessionToken = signal<string>('');
  pendingIdentityQrCode = signal<string>('');
  pendingIdentitySessionExpiresAt = signal<string>('');
  bookingStatusMessage = signal<string>('');
  reviewRating = signal<number>(0);
  reviewText = signal<string>('');

  // Booking method selection
  useContactlessCheckIn = signal<boolean>(false); // User choice for contactless

  // Pagination
  currentPage = signal<number>(1);
  itemsPerPage = signal<number>(6);
  private autoRefreshTimeout: ReturnType<typeof setTimeout> | null = null;
  private pendingIdentityCleanupTimeout: ReturnType<typeof setTimeout> | null = null;

  // Computed values
  filteredHotels = computed(() => {
    let filtered = [...this.hotels()];

    // Price filter
    const [minPrice, maxPrice] = this.priceRange();
    filtered = filtered.filter(h => h.price >= minPrice && h.price <= maxPrice);

    // Rating filter
    if (this.minRating() > 0) {
      filtered = filtered.filter(h => h.rating >= this.minRating());
    }

    // Amenities filter
    const selectedAmenities = this.selectedAmenities();
    if (selectedAmenities.length > 0) {
      filtered = filtered.filter(h =>
        selectedAmenities.some(a => h.amenities.includes(a))
      );
    }

    // Property type filter
    const selectedTypes = this.selectedPropertyTypes();
    if (selectedTypes.length > 0) {
      filtered = filtered.filter(h => selectedTypes.includes(h.type));
    }

    return filtered;
  });

  hasActiveFilters = computed(() => {
    return this.minRating() > 0 ||
           this.selectedAmenities().length > 0 ||
           this.selectedPropertyTypes().length > 0;
  });

  paginatedHotels = computed(() => {
    const filtered = this.filteredHotels();
    const page = this.currentPage();
    const perPage = this.itemsPerPage();
    const start = (page - 1) * perPage;
    return filtered.slice(start, start + perPage);
  });

  totalPages = computed(() => {
    return Math.ceil(this.filteredHotels().length / this.itemsPerPage());
  });

  uniqueAmenities = computed(() => {
    const amenities = new Set<string>();
    this.hotels().forEach(h => {
      h.amenities.forEach(a => amenities.add(a));
    });
    return Array.from(amenities).sort();
  });

  uniquePropertyTypes = computed(() => {
    const types = new Set<string>();
    this.hotels().forEach(h => types.add(h.type));
    return Array.from(types).sort();
  });

  maxPrice = computed(() => {
    const prices = this.hotels().map(h => h.price);
    return Math.max(...prices, 500000);
  });

  Math = Math; // Expose Math to template

  constructor(
    public currencyService: CurrencyService,
    public paymentService: PaymentService,
    private hotelService: HotelService,
    private authService: AuthService,
    private authModalService: AuthModalService,
    private toastService: ToastService,
    private router: Router
  ) {
    // Prevent body scroll when modal is open
    effect(() => {
      const isBooking = this.showBookingForm();
      const isReview = this.showReviewModal();
      if (isBooking || isReview) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = 'auto';
      }
    });

    // Auto-rotate carousel images
    effect(() => {
      const interval = setInterval(() => {
        this.hotels().forEach(hotel => {
          if (hotel.photos && Array.isArray(hotel.photos) && hotel.photos.length > 1) {
            const currentIndex = this.getCarouselIndex(hotel.id);
            const nextIndex = (currentIndex + 1) % hotel.photos.length;
            this.setCarouselIndex(hotel.id, nextIndex);
          }
        });
      }, 5000); // Auto-rotate every 5 seconds

      return () => clearInterval(interval);
    });

    effect(() => {
      const isLoginOpen = this.authModalService.isLoginOpen();

      // If login modal was open and is now closed, and user is logged in
      if (!isLoginOpen && this.authService.isLoggedIn() && this.pendingRoomBooking()) {
        const pending = this.pendingRoomBooking();
        if (pending) {
          console.log('✅ User logged in successfully, resuming booking...');
          // Clear the pending booking
          this.pendingRoomBooking.set(null);
          // Trigger the booking with the stored room and hotel
          this.selectRoom(pending.room, pending.hotel);
        }
      }
    });
  }

  ngOnInit(): void {
    console.log('🚀 Hotels component initialized');
    console.log('🔌 Backend URL configured: http://localhost:5001');

    // Set default dates for availability check
    this.setDefaultDates();

    this.checkBackendConnection();
    this.loadHotelsFromAPI();

    // Watch for login completion and resume pending booking

  }

  ngOnDestroy(): void {
    if (this.autoRefreshTimeout) {
      clearTimeout(this.autoRefreshTimeout);
      this.autoRefreshTimeout = null;
    }

    this.clearPendingIdentityCleanupTimer();
  }

  /**
   * Set default check-in and check-out dates for availability
   */
  private setDefaultDates(): void {
    // Set check-in to today
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];
    this.checkInDate.set(todayString);
    console.log('📅 Default check-in date set to: ' + todayString);

    // Set check-out to tomorrow (1 night stay)
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowString = tomorrow.toISOString().split('T')[0];
    this.checkOutDate.set(tomorrowString);
    console.log('📅 Default check-out date set to: ' + tomorrowString);
  }

  /**
   * Check if backend is running and accessible
   */
  private checkBackendConnection(): void {
    this.hotelService.getPublicHotels(1, 1, this.searchLocation(), this.checkInDate(), this.checkOutDate(), this.guests()).subscribe({
      next: () => {
        console.log('✅ Backend is running and connected!');
      },
      error: (error) => {
        console.error('❌ BACKEND CONNECTION FAILED:', error.message);
        console.error('⚠️ The backend server is not running or not accessible on http://localhost:5001');
        console.error('📝 To start the backend, run:');
        console.error('   cd backend/functions && npm run dev');

        if (error.status === 0) {
          console.error('💡 This appears to be a connection refused error - backend is likely not running');
        }
      }
    });
  }

  loadHotelsFromAPI(): void {
    this.isLoadingHotels.set(true);
    this.hotelError.set('');

    console.log('🔄 Loading hotels from API...');

    // Load from API
    this.hotelService.getPublicHotels(1, 50, this.searchLocation(), this.checkInDate(), this.checkOutDate(), this.guests()).subscribe({
      next: (apiResponse) => {
        console.log('📡 API Response received:', apiResponse);
        if (apiResponse.data && apiResponse.data.length > 0) {
          console.log('✅ API returned', apiResponse.data.length, 'hotels');
          // Process API response and convert images
          const apiHotels: Hotel[] = apiResponse.data.map((hotel: any) => ({
            id: hotel._id || hotel.id,
            name: hotel.name,
            location: hotel.location || hotel.address || '',
            rating: hotel.rating || 4.0,
            reviews: hotel.reviews || hotel.reviewCount || 0,
            icon: hotel.icon || 'hotel',
            type: hotel.type || hotel.hotelType || 'Hotels',
            price: hotel.basePrice || hotel.price || 0,
            discount: hotel.discount || 0,
            amenities: hotel.amenities || [],
            description: hotel.description || '',
            imageUrl: hotel.imageUrl || hotel.image || '',
            thumbnail: hotel.thumbnail || '',
            // CRITICAL: Include contactlessCheckInEnabled from API response
            contactlessCheckInEnabled: this.normalizeBoolean(hotel.contactlessCheckInEnabled),
            // Convert image URLs to array
            photos: hotel.photos && hotel.photos.length > 0
              ? hotel.photos.map((img: any) => typeof img === 'string'
                  ? { url: img, thumbnail: hotel.thumbnail || img, alt: hotel.name }
                  : img)
              : [],
            rooms: hotel.rooms && hotel.rooms.length > 0
              ? hotel.rooms.map((room: any) => ({
                  id: room._id || room.id,
                  type: room.type || room.roomType || 'Standard Room',
                  bedType: room.bedType || 'Double',
                  capacity: room.capacity || room.maxGuests || 2,
                  price: room.price || 0,
                  originalPrice: room.originalPrice || room.price || 0,
                  maxGuests: room.maxGuests || room.capacity || 2,
                  status: room.status,
                  amenities: room.amenities || [],
                  rating: room.rating || 4.0,
                  reviews: room.reviews || room.reviewCount || 0,
                  icon: room.icon || 'bed',
                  images: room.images && Array.isArray(room.images) ? room.images : []
                }))
              : []
          }));

          console.log('✅ DISPLAYING HOTELS FROM API:', apiHotels);
          this.hotels.set(apiHotels);
        } else {
          console.log('⚠️ API returned no hotel data.');
          this.hotels.set([]);
          this.hotelError.set('No hotels were returned from the backend for the current search.');
        }
        this.isLoadingHotels.set(false);
      },
      error: (error) => {
        console.error('❌ API CALL FAILED:', error);
        this.hotels.set([]);
        this.hotelError.set('Failed to load hotels from the backend.');
        this.isLoadingHotels.set(false);
      }
    });
  }

  queueAvailabilityRefresh(): void {
    this.currentPage.set(1);

    if (!this.checkInDate() || !this.checkOutDate()) {
      return;
    }

    if (this.autoRefreshTimeout) {
      clearTimeout(this.autoRefreshTimeout);
    }

    this.autoRefreshTimeout = setTimeout(() => {
      this.loadHotelsFromAPI();
      this.autoRefreshTimeout = null;
    }, 300);
  }

  /**
   * Load sample test hotels for UI testing
   */
  private loadTestHotels(): void {
    const testHotels: Hotel[] = [
      {
        id: 'hotel-1',
        name: 'Luxury Grand Palace',
        location: 'Downtown Manhattan, New York',
        rating: 4.9,
        reviews: 342,
        icon: '🏛️',
        type: 'Luxury Hotels',
        price: 350,
        discount: 10,
        amenities: ['WiFi', 'Pool', 'Gym', 'Restaurant', 'Spa', 'Parking'],
        description: 'Experience ultimate luxury with world-class amenities and impeccable service',
        photos: ['🏛️', '🛏️', '🏊', '🍽️'],
        rooms: [
          {
            id: 'room-1-1',
            type: 'Deluxe Room',
            bedType: 'King Size',
            capacity: 2,
            price: 350,
            originalPrice: 389,
            maxGuests: 2,
            amenities: ['AC', 'TV', 'WiFi', 'Mini Bar'],
            rating: 4.9,
            reviews: 156,
            icon: '🛏️'
          },
          {
            id: 'room-1-2',
            type: 'Suite',
            bedType: 'King Size',
            capacity: 4,
            price: 550,
            originalPrice: 610,
            maxGuests: 4,
            amenities: ['AC', 'Jacuzzi', 'WiFi', 'Living Area'],
            rating: 4.9,
            reviews: 89,
            icon: '🛏️'
          },
          {
            id: 'room-1-3',
            type: 'Presidential Suite',
            bedType: 'Multiple Kings',
            capacity: 6,
            price: 1200,
            originalPrice: 1330,
            maxGuests: 6,
            amenities: ['AC', 'Jacuzzi', 'WiFi', 'Dining Room', 'Private Pool'],
            rating: 5.0,
            reviews: 34,
            icon: '👑'
          }
        ]
      },
      {
        id: 'hotel-2',
        name: 'Beachside Paradise Resort',
        location: 'Miami Beach, Florida',
        rating: 4.7,
        reviews: 287,
        icon: '🏖️',
        type: 'Beach Resorts',
        price: 250,
        discount: 15,
        amenities: ['WiFi', 'Beach Access', 'Water Sports', 'Restaurant', 'Bar', 'Parking'],
        description: 'Relax by pristine beaches with all-inclusive amenities and stunning ocean views',
        photos: ['🏖️', '🌊', '🏄', '🍹'],
        rooms: [
          {
            id: 'room-2-1',
            type: 'Ocean View Room',
            bedType: 'Queen Size',
            capacity: 2,
            price: 250,
            originalPrice: 294,
            maxGuests: 2,
            amenities: ['AC', 'TV', 'WiFi', 'Balcony'],
            rating: 4.7,
            reviews: 134,
            icon: '🌅'
          },
          {
            id: 'room-2-2',
            type: 'Beachfront Villa',
            bedType: 'King Size',
            capacity: 4,
            price: 450,
            originalPrice: 529,
            maxGuests: 4,
            amenities: ['AC', 'Outdoor Shower', 'WiFi', 'Private Beach'],
            rating: 4.8,
            reviews: 92,
            icon: '🏝️'
          }
        ]
      },
      {
        id: 'hotel-3',
        name: 'Mountain Retreat Lodge',
        location: 'Aspen, Colorado',
        rating: 4.8,
        reviews: 215,
        icon: '🏔️',
        type: 'Mountain Lodges',
        price: 280,
        discount: 0,
        amenities: ['WiFi', 'Fireplace', 'Spa', 'Hiking Trails', 'Restaurant', 'Parking'],
        description: 'Escape to pristine mountain peaks with cozy lodges and natural hot springs',
        photos: ['🏔️', '❄️', '🔥', '🥾'],
        rooms: [
          {
            id: 'room-3-1',
            type: 'Cozy Mountain Room',
            bedType: 'Queen Size',
            capacity: 2,
            price: 280,
            originalPrice: 280,
            maxGuests: 2,
            amenities: ['Fireplace', 'WiFi', 'Mountain View', 'Heating'],
            rating: 4.8,
            reviews: 78,
            icon: '🔥'
          },
          {
            id: 'room-3-2',
            type: 'Mountain Suite',
            bedType: 'King Size',
            capacity: 4,
            price: 480,
            originalPrice: 480,
            maxGuests: 4,
            amenities: ['Fireplace', 'Hot Tub', 'WiFi', 'Kitchenette'],
            rating: 4.9,
            reviews: 56,
            icon: '🌲'
          }
        ]
      },
      {
        id: 'hotel-4',
        name: 'Urban Boutique Hotel',
        location: 'Brooklyn, New York',
        rating: 4.6,
        reviews: 198,
        icon: '🏙️',
        type: 'Boutique Hotels',
        price: 180,
        discount: 20,
        amenities: ['WiFi', 'Rooftop Bar', 'Gym', 'Restaurant', 'Parking'],
        description: 'Modern design meets urban convenience in the heart of the city',
        photos: ['🏙️', '🍷', '💪', '🍽️'],
        rooms: [
          {
            id: 'room-4-1',
            type: 'Standard Room',
            bedType: 'Double',
            capacity: 2,
            price: 180,
            originalPrice: 225,
            maxGuests: 2,
            amenities: ['AC', 'TV', 'WiFi', 'Desk'],
            rating: 4.6,
            reviews: 102,
            icon: '📱'
          },
          {
            id: 'room-4-2',
            type: 'Premium Room',
            bedType: 'King Size',
            capacity: 3,
            price: 320,
            originalPrice: 400,
            maxGuests: 3,
            amenities: ['AC', 'Smart TV', 'WiFi', 'Work Area'],
            rating: 4.7,
            reviews: 67,
            icon: '💻'
          }
        ]
      },
      {
        id: 'hotel-5',
        name: 'City Center Inn',
        location: 'Chicago, Illinois',
        rating: 4.5,
        reviews: 167,
        icon: '🏢',
        type: 'Business Hotels',
        price: 150,
        discount: 25,
        amenities: ['WiFi', 'Business Center', 'Gym', 'Café', 'Meeting Rooms'],
        description: 'Perfect for business travelers with modern facilities and excellent connectivity',
        photos: ['🏢', '💼', '📞', '☕'],
        rooms: [
          {
            id: 'room-5-1',
            type: 'Business Room',
            bedType: 'Queen Size',
            capacity: 1,
            price: 150,
            originalPrice: 200,
            maxGuests: 1,
            amenities: ['AC', 'Work Desk', 'WiFi', 'Phone'],
            rating: 4.5,
            reviews: 89,
            icon: '💼'
          },
          {
            id: 'room-5-2',
            type: 'Executive Room',
            bedType: 'King Size',
            capacity: 2,
            price: 280,
            originalPrice: 373,
            maxGuests: 2,
            amenities: ['AC', 'Executive Desk', 'WiFi', 'Lounge Access'],
            rating: 4.6,
            reviews: 78,
            icon: '👔'
          }
        ]
      },
      {
        id: 'hotel-6',
        name: 'Tropical Paradise Island',
        location: 'Maldives',
        rating: 4.9,
        reviews: 512,
        icon: '🏝️',
        type: 'Island Resorts',
        price: 800,
        discount: 5,
        amenities: ['All-Inclusive', 'Water Sports', 'Snorkeling', 'Overwater Bungalows', 'Restaurant', 'Spa'],
        description: 'Ultimate tropical escape with overwater bungalows and pristine reefs',
        photos: ['🏝️', '🤿', '🐠', '🌴'],
        rooms: [
          {
            id: 'room-6-1',
            type: 'Beach Bungalow',
            bedType: 'King Size',
            capacity: 2,
            price: 800,
            originalPrice: 842,
            maxGuests: 2,
            amenities: ['AC', 'Private Beach', 'Outdoor Shower', 'WiFi'],
            rating: 4.9,
            reviews: 234,
            icon: '🌴'
          },
          {
            id: 'room-6-2',
            type: 'Overwater Bungalow',
            bedType: 'King Size',
            capacity: 2,
            price: 1200,
            originalPrice: 1260,
            maxGuests: 2,
            amenities: ['AC', 'Glass Floor', 'Private Deck', 'WiFi'],
            rating: 5.0,
            reviews: 278,
            icon: '💎'
          }
        ]
      }
    ];

    this.hotels.set(testHotels);
    console.log('✅ Test hotels loaded:', testHotels.length);
  }

  search(): void {
    if (!this.checkInDate() || !this.checkOutDate() || !this.searchLocation()) {
      this.toastService.warning('Please fill in all search fields');
      return;
    }

    // Reset pagination on new search
    this.currentPage.set(1);

    const location = this.searchLocation().toLowerCase();

    console.log('🔍 Searching hotels with filters:', {
      location,
      checkIn: this.checkInDate(),
      checkOut: this.checkOutDate(),
      guests: this.guests(),
      priceRange: this.priceRange(),
      minRating: this.minRating(),
      amenities: this.selectedAmenities(),
      propertyTypes: this.selectedPropertyTypes()
    });

    // Filter dummy data based on search criteria
    const searchResults = this.hotels().filter((hotel) => {
      // Location filter - case insensitive substring match
      const locationMatch = hotel.location.toLowerCase().includes(location);

      // Price filter
      const priceMatch = hotel.price >= this.priceRange()[0] && hotel.price <= this.priceRange()[1];

      // Rating filter
      const ratingMatch = hotel.rating >= this.minRating();

      // Amenities filter - at least one amenity must match if amenities selected
      const amenitiesMatch = this.selectedAmenities().length === 0 ||
        this.selectedAmenities().some(a => hotel.amenities.includes(a));

      // Property type filter
      const typeMatch = this.selectedPropertyTypes().length === 0 ||
        this.selectedPropertyTypes().includes(hotel.type);

      return locationMatch && priceMatch && ratingMatch && amenitiesMatch && typeMatch;
    });

    if (searchResults.length > 0) {
      console.log('✅ Found', searchResults.length, 'hotels matching search');
      this.hotelError.set('');
    } else {
      this.hotelError.set('No hotels found matching your search criteria. Try adjusting your filters.');
      console.log('⚠️ No hotels found for search');
    }

    // Note: The filtered hotels are already applied via computed filteredHotels()
    // which uses the filter signals, so the display updates automatically

    setTimeout(() => {
      document.getElementById('featured-hotels')?.scrollIntoView({ behavior: 'smooth' });
    }, 300);
  }

  toggleExpanded(hotelId: string): void {
    const expanded = new Set(this.expandedHotelIds());
    if (expanded.has(hotelId)) {
      expanded.delete(hotelId);
    } else {
      expanded.add(hotelId);
    }
    this.expandedHotelIds.set(expanded);
  }

  isExpanded(hotelId: string): boolean {
    return this.expandedHotelIds().has(hotelId);
  }

  private normalizeBoolean(value: unknown): boolean {
    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      return normalized === 'true' || normalized === '1' || normalized === 'yes';
    }

    if (typeof value === 'number') {
      return value === 1;
    }

    return false;
  }

  isSelectedHotelContactless(): boolean {
    const hotel = this.selectedHotel();
    const contactlessEnabled = this.normalizeBoolean((hotel as any)?.contactlessCheckInEnabled);

    // Debug logging
    if (hotel) {
      console.log('🔍 isSelectedHotelContactless check:');
      console.log('  Hotel:', hotel.name);
      console.log('  contactlessCheckInEnabled value:', (hotel as any)?.contactlessCheckInEnabled);
      console.log('  Type:', typeof (hotel as any)?.contactlessCheckInEnabled);
      console.log('  === true?', contactlessEnabled);
    }

    return contactlessEnabled;
  }

  getBookingReferencePreview(): string {
    const hotelCode = (this.selectedHotel()?.name || 'HOTEL')
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase()
      .padEnd(4, 'X');
    const roomCode = (this.selectedRoom()?.id || 'ROOM').slice(-4).toUpperCase();
    const checkInCode = (this.checkInDate() || '0000-00-00').replace(/-/g, '').slice(-6);

    return `${hotelCode}-${checkInCode}-${roomCode}`;
  }

  toggleFavorite(hotelId: string): void {
    const favs = new Set(this.favorites());
    if (favs.has(hotelId)) {
      favs.delete(hotelId);
    } else {
      favs.add(hotelId);
    }
    this.favorites.set(favs);
  }

  isFavorite(hotelId: string): boolean {
    return this.favorites().has(hotelId);
  }

  getGroupedRooms(hotel: Hotel): GroupedRoom[] {
    const variantMap = new Map<string, RoomVariant>();
    const typeVariantsMap = new Map<string, RoomVariant[]>();

    hotel.rooms.forEach(room => {
      // Create a unique key for this room variant (same type, bed type, price, amenities)
      const amenitiesKey = [...room.amenities].sort().join('|');
      const variantKey = `${room.type}|${room.bedType}|${room.price}|${room.maxGuests}|${amenitiesKey}`;

      if (!variantMap.has(variantKey)) {
        // Create a new variant
        const variant: RoomVariant = {
          id: room.id, // Use the first room's ID as the variant ID
          type: room.type,
          bedType: room.bedType,
          price: room.price,
          originalPrice: room.originalPrice || room.price,
          amenities: room.amenities,
          maxGuests: room.maxGuests,
          rating: room.rating,
          reviews: room.reviews,
          icon: room.icon,
          images: room.images,
          availableCount: 0,
          roomIds: []
        };
        variantMap.set(variantKey, variant);
      }

      // Add this room to the variant
      const variant = variantMap.get(variantKey)!;
      
      // If we have a date range, all rooms returned are available for those dates.
      // If not, we only count rooms that are physically 'available'.
      const isActuallyAvailable = this.checkInDate() && this.checkOutDate() 
        ? true 
        : room.status === 'available';

      if (isActuallyAvailable) {
        variant.availableCount++;
      }
      variant.roomIds.push(room.id);
    });

    // Group variants by room type
    variantMap.forEach((variant, _key) => {
      if (!typeVariantsMap.has(variant.type)) {
        typeVariantsMap.set(variant.type, []);
      }
      typeVariantsMap.get(variant.type)!.push(variant);
    });

    // Convert to GroupedRoom format
    return Array.from(typeVariantsMap.entries()).map(([type, variants]) => ({
      type,
      variants,
      availableCount: variants.reduce((sum, v) => sum + v.availableCount, 0)
    }));
  }

  getTotalAvailableRooms(hotel: Hotel): number {
    return this.getGroupedRooms(hotel).reduce((sum, room) => sum + room.availableCount, 0);
  }

  getCarouselIndex(hotelId: string): number {
    return this.carouselIndices().get(hotelId) || 0;
  }

  setCarouselIndex(hotelId: string, index: number): void {
    const newIndices = new Map(this.carouselIndices());
    newIndices.set(hotelId, index);
    this.carouselIndices.set(newIndices);
  }

  previousImage(hotelId: string): void {
    const currentIndex = this.getCarouselIndex(hotelId);
    const hotel = this.hotels().find(h => h.id === hotelId);
    if (hotel && hotel.photos && Array.isArray(hotel.photos) && hotel.photos.length > 0) {
      const prevIndex = (currentIndex - 1 + hotel.photos.length) % hotel.photos.length;
      this.setCarouselIndex(hotelId, prevIndex);
    }
  }

  nextImage(hotelId: string): void {
    const currentIndex = this.getCarouselIndex(hotelId);
    const hotel = this.hotels().find(h => h.id === hotelId);
    if (hotel && hotel.photos && Array.isArray(hotel.photos) && hotel.photos.length > 0) {
      const nextIndex = (currentIndex + 1) % hotel.photos.length;
      this.setCarouselIndex(hotelId, nextIndex);
    }
  }

  getCurrentImage(hotel: Hotel): string {
    const index = this.getCarouselIndex(hotel.id);
    if (!hotel.photos || hotel.photos.length === 0) {
      return hotel.icon || '🏨';
    }

    const currentImage = hotel.photos[index];
    // If it's an object with URL (from API)
    if (typeof currentImage === 'object' && 'url' in currentImage) {
      return this.buildImageUrl(currentImage.url);
    }
    // If it's a string starting with http, it's a full URL
    if (typeof currentImage === 'string' && currentImage.startsWith('http')) {
      return currentImage;
    }
    // If it's a relative path, build full URL
    if (typeof currentImage === 'string' && !currentImage.startsWith('http') && !currentImage.match(/^[🏨🏝️👔💎🤿🐠🌴]/)) {
      return this.buildImageUrl(currentImage);
    }
    // Otherwise, treat as emoji or fallback
    return currentImage as string;
  }

  // ==================== ROOM IMAGE CAROUSEL ====================
  getRoomImageIndex(roomId: string): number {
    return this.roomImageIndices().get(roomId) || 0;
  }

  setRoomImageIndex(roomId: string, index: number): void {
    const newIndices = new Map(this.roomImageIndices());
    newIndices.set(roomId, index);
    this.roomImageIndices.set(newIndices);
  }

  previousRoomImage(roomId: string): void {
    const currentIndex = this.getRoomImageIndex(roomId);
    const allRooms = this.hotels().flatMap(h => h.rooms);
    const room = allRooms.find(r => r.id === roomId);
    if (room && room.images && Array.isArray(room.images) && room.images.length > 0) {
      const prevIndex = (currentIndex - 1 + room.images.length) % room.images.length;
      this.setRoomImageIndex(roomId, prevIndex);
    }
  }

  nextRoomImage(roomId: string): void {
    const currentIndex = this.getRoomImageIndex(roomId);
    const allRooms = this.hotels().flatMap(h => h.rooms);
    const room = allRooms.find(r => r.id === roomId);
    if (room && room.images && Array.isArray(room.images) && room.images.length > 0) {
      const nextIndex = (currentIndex + 1) % room.images.length;
      this.setRoomImageIndex(roomId, nextIndex);
    }
  }

  // ==================== ROOM GROUP PAGINATION ====================
  getRoomGroupPageKey(hotelId: string, roomType: string): string {
    return `${hotelId}_${roomType}`;
  }

  getRoomGroupPage(hotelId: string, roomType: string): number {
    const key = this.getRoomGroupPageKey(hotelId, roomType);
    return this.roomGroupPages().get(key) || 1;
  }

  setRoomGroupPage(hotelId: string, roomType: string, page: number): void {
    const key = this.getRoomGroupPageKey(hotelId, roomType);
    const newPages = new Map(this.roomGroupPages());
    newPages.set(key, page);
    this.roomGroupPages.set(newPages);
  }

  getPaginatedRooms(rooms: Room[]): Room[] {
    // This will be called with the full room list for a specific type
    // We need hotelId and roomType to determine pagination
    // This will be handled in template with proper context
    return rooms;
  }

  getDisplayedRooms(hotelId: string, roomType: string, allRooms: Room[] | RoomVariant[]): Room[] | RoomVariant[] {
    const currentPage = this.getRoomGroupPage(hotelId, roomType);
    const startIndex = (currentPage - 1) * this.roomsPerPage;
    const endIndex = startIndex + this.roomsPerPage;
    return allRooms.slice(startIndex, endIndex);
  }

  getTotalRoomPages(totalRooms: number): number {
    return Math.ceil(totalRooms / this.roomsPerPage);
  }

  canGoToPreviousPage(hotelId: string, roomType: string): boolean {
    return this.getRoomGroupPage(hotelId, roomType) > 1;
  }

  canGoToNextPage(hotelId: string, roomType: string, totalRooms: number): boolean {
    const currentPage = this.getRoomGroupPage(hotelId, roomType);
    const totalPages = this.getTotalRoomPages(totalRooms);
    return currentPage < totalPages;
  }

  goToPreviousRoomPage(hotelId: string, roomType: string): void {
    const currentPage = this.getRoomGroupPage(hotelId, roomType);
    if (currentPage > 1) {
      this.setRoomGroupPage(hotelId, roomType, currentPage - 1);
    }
  }

  goToNextRoomPage(hotelId: string, roomType: string): void {
    const currentPage = this.getRoomGroupPage(hotelId, roomType);
    this.setRoomGroupPage(hotelId, roomType, currentPage + 1);
  }

  selectRoomVariant(variant: RoomVariant, hotel: Hotel): void {
    // Get the first available room from the variant
    const availableRoom = hotel.rooms.find(r => variant.roomIds.includes(r.id));
    if (availableRoom) {
      this.selectRoom(availableRoom, hotel);
    }
  }

  selectRoom(room: Room, hotel: Hotel): void {
    // Check if user is logged in
    if (!this.authService.isLoggedIn()) {
      console.log('👤 Not logged in - showing login overlay');
      // Store the pending booking to resume after login
      this.pendingRoomBooking.set({ room, hotel });
      // Open login overlay
      this.authModalService.openLogin();
      return;
    }

    // Check if dates are selected
    if (!this.checkInDate() || !this.checkOutDate()) {
      console.log('📅 Dates not selected - showing date picker overlay');
      this.pendingRoomForDates.set({ room, hotel });
      this.tempCheckInDate.set('');
      this.tempCheckOutDate.set('');
      this.showDatePickerOverlay.set(true);
      return;
    }

    // Validate date range
    const checkIn = new Date(this.checkInDate());
    const checkOut = new Date(this.checkOutDate());

    console.log('📅 Frontend date check:');
    console.log('   checkInDate() input:', this.checkInDate());
    console.log('   checkOutDate() input:', this.checkOutDate());
    console.log('   checkIn Date object:', checkIn);
    console.log('   checkOut Date object:', checkOut);
    console.log('   checkIn ISO:', checkIn.toISOString());
    console.log('   checkOut ISO:', checkOut.toISOString());

    if (checkIn >= checkOut) {
      this.toastService.warning('Check-out date must be after check-in date');
      return;
    }

    // Check room availability for the selected dates
    this.isLoadingBooking.set(true);
    this.bookingError.set('');

    this.hotelService.checkRoomAvailability(room.id, checkIn, checkOut).subscribe({
      next: (response) => {
        this.isLoadingBooking.set(false);

        if (response.data.isAvailable) {
          console.log('✅ Room is available for selected dates:', response.data);
          this.toastService.success(`Room is available for ${response.data.numberOfNights} night(s)`);

          // Pre-fill customer info from logged-in user
          const user = this.authService.getCurrentUser();
          if (user) {
            this.customerName.set(user.name || '');
            this.customerEmail.set(user.email || '');
            this.customerPhone.set(user.phone || '');
            console.log('✅ Pre-filled customer info from logged-in user:', {
              name: user.name,
              email: user.email,
              phone: user.phone
            });
          }

          this.selectedHotel.set(hotel);
          this.selectedRoom.set(room);
          this.useContactlessCheckIn.set(false);
          this.currentBookingStep.set(1);
          this.showBookingForm.set(true);
        } else {
          console.log('❌ Room is not available for selected dates');
          const nights = response.data.numberOfNights || Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
          const errorMsg = `Sorry, this room is not available for the selected dates (${nights} night(s)). Please select different dates.`;
          this.bookingError.set(errorMsg);
          this.toastService.error(errorMsg);
        }
      },
      error: (error) => {
        this.isLoadingBooking.set(false);
        const errorMsg = 'Failed to check room availability. Please try again.';
        this.bookingError.set(errorMsg);
        console.error('❌ Availability check error:', error);
        this.toastService.error(errorMsg);
      }
    });
  }

  /**
   * Decrement room availability after successful booking
   * This immediately updates the UI by removing the booked room from inventory
   */
  decrementRoomAvailability(): void {
    const selectedHotel = this.selectedHotel();
    const selectedRoom = this.selectedRoom();

    if (!selectedHotel || !selectedRoom) {
      console.log('⚠️ No hotel or room selected for decrement');
      return;
    }

    // Find the booked room in the hotel's rooms array
    const roomIndex = selectedHotel.rooms.findIndex(r => r.id === selectedRoom.id);

    if (roomIndex !== -1) {
      // Remove this room from the inventory
      selectedHotel.rooms.splice(roomIndex, 1);
      console.log(`📉 Room decremented. Remaining rooms of type "${selectedRoom.type}": ${selectedHotel.rooms.filter(r => r.type === selectedRoom.type).length}`);

      // Update the hotels signal to trigger UI refresh
      const updatedHotels = this.hotels().map(h =>
        h.id === selectedHotel.id ? selectedHotel : h
      );
      this.hotels.set(updatedHotels);
      console.log('✅ Room availability updated in UI');
    } else {
      console.log('⚠️ Booked room not found in hotel rooms array');
    }
  }

  closeBooking(): void {
    this.showBookingForm.set(false);
    this.selectedHotel.set(null);
    this.selectedRoom.set(null);
    this.useContactlessCheckIn.set(false); // Reset to traditional booking by default
    this.clearPendingIdentityState();
    this.resetBookingForm();
    this.currentBookingStep.set(1);
  }

  nextStep(): void {
    if (this.currentBookingStep() < 4) {
      this.currentBookingStep.update(s => s + 1);
    }
  }

  prevStep(): void {
    if (this.currentBookingStep() > 1) {
      this.currentBookingStep.update(s => s - 1);
    }
  }

  private clearPendingIdentityCleanupTimer(): void {
    if (this.pendingIdentityCleanupTimeout) {
      clearTimeout(this.pendingIdentityCleanupTimeout);
      this.pendingIdentityCleanupTimeout = null;
    }
  }

  private clearPendingIdentityState(): void {
    this.clearPendingIdentityCleanupTimer();
    this.pendingIdentityBookingId.set(null);
    this.pendingIdentitySessionUrl.set('');
    this.pendingIdentitySessionToken.set('');
    this.pendingIdentityQrCode.set('');
    this.pendingIdentitySessionExpiresAt.set('');
  }

  private schedulePendingIdentityCleanup(expiresAt?: string | null): void {
    this.clearPendingIdentityCleanupTimer();

    if (!expiresAt) {
      return;
    }

    const expiresAtMs = new Date(expiresAt).getTime();
    if (Number.isNaN(expiresAtMs)) {
      return;
    }

    const msUntilExpiry = expiresAtMs - Date.now();
    if (msUntilExpiry <= 0) {
      this.cleanupPendingIdentitySession('Self check-in session expired before completion. Please start again.');
      return;
    }

    this.pendingIdentityCleanupTimeout = setTimeout(() => {
      this.cleanupPendingIdentitySession('Self check-in session expired before completion. The pending session was removed.');
    }, msUntilExpiry + 1000);
  }

  private cleanupPendingIdentitySession(message: string): void {
    const pendingBookingId = this.pendingIdentityBookingId();

    this.showIdentityVerification.set(false);

    if (!pendingBookingId) {
      this.clearPendingIdentityState();
      return;
    }

    this.hotelService.cleanupIdentityVerification(pendingBookingId).subscribe({
      next: () => {
        this.clearPendingIdentityState();
        this.bookingError.set(message);
        this.loadHotelsFromAPI();
      },
      error: () => {
        this.clearPendingIdentityState();
        this.bookingError.set('Pending self check-in session expired, but cleanup may need manual review.');
      }
    });
  }

  closeDatePickerOverlay(): void {
    this.showDatePickerOverlay.set(false);
    this.pendingRoomForDates.set(null);
    this.tempCheckInDate.set('');
    this.tempCheckOutDate.set('');
  }

  confirmDatesAndBook(): void {
    // Validate dates
    if (!this.tempCheckInDate() || !this.tempCheckOutDate()) {
      this.toastService.warning('Please select both check-in and check-out dates');
      return;
    }

    const checkIn = new Date(this.tempCheckInDate());
    const checkOut = new Date(this.tempCheckOutDate());

    if (checkIn >= checkOut) {
      this.toastService.warning('Check-out date must be after check-in date');
      return;
    }

    // Set the dates on the main component
    this.checkInDate.set(this.tempCheckInDate());
    this.checkOutDate.set(this.tempCheckOutDate());

    // Close the overlay
    const pending = this.pendingRoomForDates();
    this.closeDatePickerOverlay();

    // Proceed with booking if we have room and hotel
    if (pending) {
      this.selectRoom(pending.room, pending.hotel);
    }
  }

  calculateStayDays(): number {
    if (!this.checkInDate() || !this.checkOutDate()) return 0;
    const checkIn = new Date(this.checkInDate());
    const checkOut = new Date(this.checkOutDate());
    const days = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24);
    return Math.max(1, days);
  }

  calculateTotalPrice(): number {
    if (!this.selectedRoom()) return 0;
    const stayDays = this.calculateStayDays();
    const roomCount = this.rooms();
    return this.selectedRoom()!.price * stayDays * roomCount;
  }

  submitBooking(): void {
    if (!this.customerName() || !this.customerEmail() || !this.customerPhone()) {
      this.bookingError.set('Please fill in all required fields');
      return;
    }

    if (!this.selectedHotel() || !this.selectedRoom()) {
      this.bookingError.set('Please select a room');
      return;
    }

    const hotel = this.selectedHotel();
    const hotelSupportsContactless = this.normalizeBoolean((hotel as any)?.contactlessCheckInEnabled);
    const userWantsContactless = this.useContactlessCheckIn();

    console.log('🏨 ============ BOOKING SUBMISSION ============');
    console.log(`🏨 Hotel: ${hotel?.name}`);
    console.log(`🔐 Hotel supports contactless: ${hotelSupportsContactless}`);
    console.log(`🔐 User wants contactless: ${userWantsContactless}`);
    console.log('🏨 ============ END DEBUG ============');

    // If hotel supports contactless AND user chose it, use contactless flow
    if (hotelSupportsContactless && userWantsContactless) {
      console.log('✅ CONTACTLESS: Hotel supports + User chose contactless');
      console.log('🔐 Creating pending booking and identity session');
      this.hotelAutoConfirmationEnabled.set(true);
      this.isLoadingBooking.set(true);
      this.bookingError.set('');

      const seedIdentity = {
        bookingReference: this.getBookingReferencePreview(),
        fullName: this.customerName(),
        idType: 'passport',
        idNumber: '',
        verified: false
      };

      this.hotelService.createBookingWithAutoConfirmation({
        hotelId: this.selectedHotel()!.id,
        roomId: this.selectedRoom()!.id,
        checkIn: this.checkInDate(),
        checkOut: this.checkOutDate(),
        guests: this.guests(),
        roomCount: this.rooms(),
        totalPrice: this.calculateTotalPrice(),
        customerName: this.customerName(),
        customerEmail: this.customerEmail(),
        customerPhone: this.customerPhone(),
        specialRequests: this.specialRequests()
      }, seedIdentity).subscribe({
        next: (response: any) => {
          if (response?.status === 'error' || !response?.data?._id) {
            this.bookingError.set(response?.message || 'Failed to start self check-in.');
            this.isLoadingBooking.set(false);
            return;
          }

          const createdBooking = response.data;
          const session = createdBooking.identityVerificationSession || {};
          this.pendingIdentityBookingId.set(createdBooking._id);
          this.pendingIdentitySessionUrl.set(session?.qrSession?.url || '');
          this.pendingIdentitySessionToken.set(session?.qrSession?.token || '');
          this.pendingIdentityQrCode.set(session?.qrCode || '');
          this.pendingIdentitySessionExpiresAt.set(session?.qrSession?.expiresAt || '');
          this.schedulePendingIdentityCleanup(session?.qrSession?.expiresAt || '');
          this.showIdentityVerification.set(true);
          this.isLoadingBooking.set(false);
        },
        error: (error: any) => {
          console.error('❌ Failed to create self check-in booking:', error);
          this.bookingError.set('Failed to start self check-in. Please try again.');
          this.isLoadingBooking.set(false);
        }
      });
    } else {
      // Traditional payment flow
      console.log('💳 TRADITIONAL: Using payment flow');

      const paymentMethod = this.selectedPaymentMethod();
      console.log('💳 Selected payment method:', paymentMethod);

      if (!paymentMethod) {
        console.log('⚠️ No payment method selected - cannot proceed');
        this.bookingError.set('Please select a payment method');
        return;
      }

      console.log('✅ Payment method confirmed - proceeding with booking');
      this.hotelAutoConfirmationEnabled.set(false);
      this.completeBookingFlow(null);
    }
  }

  onIdentityVerified(verification: any): void {
    console.log('🔐 ✅ IDENTITY VERIFIED - Callback triggered');
    console.log('🆔 Verification data received:', verification);
    this.showIdentityVerification.set(false);
    this.clearPendingIdentityCleanupTimer();
    console.log('✅ Identity verification modal hidden');

    const pendingBookingId = this.pendingIdentityBookingId();
    if (pendingBookingId) {
      this.isLoadingBooking.set(true);
      this.bookingError.set('');

      this.hotelService.submitIdentityVerification(pendingBookingId, verification, 'web', this.pendingIdentitySessionToken()).subscribe({
        next: (response: any) => {
          this.isLoadingBooking.set(false);

          if (response?.status === 'error') {
            this.bookingError.set(response?.message || 'Failed to submit identity verification.');
            return;
          }

          const bookingStatus = response?.data?.bookingStatus;

          if (bookingStatus === 'confirmed') {
            this.bookingSuccess.set(true);
            this.bookingStatusMessage.set(`Your stay at ${this.selectedHotel()?.name} has been successfully booked.`);
            this.handleBookingCreated({ _id: pendingBookingId }, true, this.calculateTotalPrice());
            this.clearPendingIdentityState();

            setTimeout(() => {
              this.closeBooking();
              this.bookingSuccess.set(false);
            }, 2500);
          } else {
            this.bookingSuccess.set(true);
            this.bookingStatusMessage.set('Identity submitted. Hotel staff will review it before approving self check-in. You can continue to your dashboard.');
            this.handleBookingCreated({ _id: pendingBookingId }, true, this.calculateTotalPrice());
            this.clearPendingIdentityState();
            
            // For manual review, we keep the modal open a bit longer or let the user close it
            setTimeout(() => {
              this.closeBooking();
              this.bookingSuccess.set(false);
            }, 5000);
          }
        },
        error: (error: any) => {
          console.error('❌ Failed to submit identity verification:', error);
          if (error?.status === 410) {
            this.clearPendingIdentityState();
            this.bookingError.set('Self check-in session expired before submission completed. Please start again.');
            this.loadHotelsFromAPI();
            return;
          }

          this.bookingError.set('Failed to submit identity verification. Please try again.');
          this.isLoadingBooking.set(false);
        }
      });
      return;
    }

    if (verification?.fallbackRequired || !verification?.verified) {
      console.log('🟠 Verification requires manual review - creating standard booking fallback');
      this.hotelAutoConfirmationEnabled.set(false);
      this.toastService.warning(
        'Automatic self check-in was not approved. Your booking will continue and the hotel team will verify identity manually before digital access is issued.',
        7000
      );
      this.completeBookingFlow(null);
      return;
    }

    // Complete booking with smart lock access
    console.log('🔐 Calling completeBookingFlow with verification data');
    this.completeBookingFlow(verification);
  }

  onIdentityVerificationCancelled(): void {
    console.log('🔐 ❌ IDENTITY VERIFICATION CANCELLED - Callback triggered');
    this.cleanupPendingIdentitySession('Self check-in cancelled. No pending verification session was kept.');
  }

  useManualCheckInInstead(): void {
    this.useContactlessCheckIn.set(false);
    this.bookingError.set('');
    const pendingBookingId = this.pendingIdentityBookingId();
    this.showIdentityVerification.set(false);
    this.clearPendingIdentityCleanupTimer();

    if (!pendingBookingId) {
      this.toastService.warning('Switched back to front desk check-in. Choose a payment method to continue the manual booking flow.');
      return;
    }

    this.hotelService.cleanupIdentityVerification(pendingBookingId).subscribe({
      next: () => {
        this.clearPendingIdentityState();
        this.loadHotelsFromAPI();
        this.toastService.warning('Switched back to front desk check-in. The temporary self check-in session was removed.');
      },
      error: () => {
        this.clearPendingIdentityState();
        this.toastService.warning('Switched back to front desk check-in. Pending self check-in cleanup may need manual review.');
      }
    });
  }

  completeBookingFlow(identityVerification: any): void {
    console.log('📋 completeBookingFlow called');
    console.log('🔐 Identity Verification provided?', !!identityVerification);

    // DEBUG: Check if backend is reachable
    console.log('🔌 Backend URL:', 'http://localhost:5001');
    console.log('⚠️ IMPORTANT: Make sure backend is running on port 5001!');
    console.log('   Run: cd backend/functions && npm run dev');

    this.isLoadingBooking.set(true);
    this.bookingError.set('');

    const booking: Booking = {
      hotelId: this.selectedHotel()!.id,
      roomId: this.selectedRoom()!.id,
      checkIn: this.checkInDate(),
      checkOut: this.checkOutDate(),
      guests: this.guests(),
      roomCount: this.rooms(),
      totalPrice: this.calculateTotalPrice(),
      customerName: this.customerName(),
      customerEmail: this.customerEmail(),
      customerPhone: this.customerPhone()
    };

    console.log('📊 Booking data:', booking);

    // If identity verification is provided, use auto-confirmation flow
    if (identityVerification) {
      console.log('🔐 Using CONTACTLESS auto-confirmation flow');
      console.log('🆔 Verification data:', identityVerification);

      this.hotelService.createBookingWithAutoConfirmation(booking, identityVerification).subscribe({
        next: (response: any) => {
          console.log('✅ Booking created with auto-confirmation:', response.data);
          this.bookingSuccess.set(true);
          this.handleBookingCreated(response?.data, true, booking.totalPrice);

          setTimeout(() => {
            this.closeBooking();
            this.bookingSuccess.set(false);
          }, 1500);

          this.isLoadingBooking.set(false);
        },
        error: (error: any) => {
          console.error('Error creating booking with auto-confirmation:', error);
          this.bookingError.set('Failed to complete booking. Please try again.');
          this.isLoadingBooking.set(false);
        }
      });
    } else {
      // Traditional booking flow - save to backend
      console.log('📋 Using TRADITIONAL booking flow (no identity verification)');

      this.hotelService.createBooking(booking).subscribe({
        next: (response: any) => {
          console.log('✅ Booking API response:', response);
          console.log('✅ Booking created successfully:', response.data);
          this.bookingSuccess.set(true);
          this.handleBookingCreated(response?.data, false, booking.totalPrice);

          setTimeout(() => {
            this.closeBooking();
            this.bookingSuccess.set(false);
          }, 1500);

          this.isLoadingBooking.set(false);
        },
        error: (error: any) => {
          console.error('❌ Booking API Error:', error);
          console.error('Status:', error.status);
          console.error('Message:', error.message);
          console.error('Response:', error.error);
          this.bookingError.set(`Failed to complete booking: ${error.error?.message || error.message}`);
          this.isLoadingBooking.set(false);
        }
      });
    }
  }

  private handleBookingCreated(responseData: any, contactless: boolean, totalPrice: number): void {
    const bookingId = responseData?._id || responseData?.bookingId || responseData?.data?._id || null;

    this.decrementRoomAvailability();
    this.loadHotelsFromAPI();

    const successMessage = contactless
      ? `Booking confirmed for ${this.selectedHotel()!.name}. Contactless room access is being prepared in your dashboard.`
      : `Booking confirmed for ${this.selectedHotel()!.name}. You can view the stay in your customer dashboard.`;
    this.toastService.success(successMessage, 5000);

    if (bookingId) {
      sessionStorage.setItem('pendingHotelStay', JSON.stringify({
        bookingId,
        stayMenuItem: contactless ? 'smart-key' : undefined
      }));

      window.dispatchEvent(new CustomEvent('hotelBookingCreated', {
        detail: {
          bookingId,
          stayMenuItem: contactless ? 'smart-key' : undefined
        }
      }));

      window.dispatchEvent(new CustomEvent('switchTab', { detail: 'hotels' }));
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('openHotelStay', {
          detail: {
            bookingId,
            stayMenuItem: contactless ? 'smart-key' : undefined
          }
        }));
      }, 250);
    }
  }

  resetBookingForm(): void {
    this.customerName.set('');
    this.customerEmail.set('');
    this.customerPhone.set('');
    this.specialRequests.set('');
    this.bookingError.set('');
    this.bookingSuccess.set(false);
    this.resetPaymentForm();
  }

  resetPaymentForm(): void {
    this.selectedPaymentMethod.set('');
    this.cardNumber.set('');
    this.cardholderName.set('');
    this.expiryMonth.set('');
    this.expiryYear.set('');
    this.cvv.set('');
    this.bankName.set('');
    this.accountNumber.set('');
    this.accountName.set('');
    this.bankCode.set('');
    this.mobileMoneyProvider.set('');
    this.mobileMoneyPhone.set('');
    this.walletId.set('');
    this.paymentError.set('');
    this.paymentSuccess.set(false);
    this.transactionId.set('');
  }

  getPaymentMethods(): Array<{ id: string; name: string; icon: string; description: string }> {
    return [
      { id: 'credit-card', name: 'Credit Card', icon: '💳', description: 'Visa, Mastercard' },
      { id: 'debit-card', name: 'Debit Card', icon: '💳', description: 'ATM Card' },
      { id: 'bank-transfer', name: 'Bank Transfer', icon: '🏦', description: 'Direct transfer' },
      { id: 'mobile-money', name: 'Mobile Money', icon: '📱', description: 'Phone payment' },
      { id: 'wallet', name: 'Digital Wallet', icon: '👛', description: 'Online wallet' }
    ];
  }

  validatePaymentDetails(): boolean {
    const method = this.selectedPaymentMethod();

    if (!method) {
      this.paymentError.set('Please select a payment method');
      return false;
    }

    if (method === 'credit-card' || method === 'debit-card') {
      if (!this.cardNumber() || !this.cardholderName() || !this.expiryMonth() || !this.expiryYear() || !this.cvv()) {
        this.paymentError.set('Please fill in all card details');
        return false;
      }
      if (this.cardNumber().replace(/\s/g, '').length < 13) {
        this.paymentError.set('Invalid card number');
        return false;
      }
      if (this.cvv().length < 3 || this.cvv().length > 4) {
        this.paymentError.set('Invalid CVV');
        return false;
      }
    } else if (method === 'bank-transfer') {
      if (!this.bankName() || !this.accountNumber() || !this.accountName()) {
        this.paymentError.set('Please fill in all bank details');
        return false;
      }
    } else if (method === 'mobile-money') {
      if (!this.mobileMoneyProvider() || !this.mobileMoneyPhone()) {
        this.paymentError.set('Please fill in mobile money details');
        return false;
      }
      if (this.mobileMoneyPhone().length < 10) {
        this.paymentError.set('Invalid phone number');
        return false;
      }
    } else if (method === 'wallet') {
      if (!this.walletId()) {
        this.paymentError.set('Please enter wallet ID');
        return false;
      }
    }

    return true;
  }

  submitPayment(): void {
    if (!this.validatePaymentDetails()) {
      return;
    }

    if (!this.selectedHotel() || !this.selectedRoom()) {
      this.paymentError.set('Booking details missing');
      return;
    }

    this.isProcessingPayment.set(true);
    this.paymentError.set('');

    const paymentRequest = {
      orderId: `HOTEL-${Date.now()}`,
      amount: this.calculateTotalPrice(),
      currency: this.currencyService.currencyCode(),
      paymentMethod: this.selectedPaymentMethod(),
      cardDetails: this.selectedPaymentMethod() === 'credit-card' || this.selectedPaymentMethod() === 'debit-card' ? {
        cardNumber: this.cardNumber(),
        cardholderName: this.cardholderName(),
        expiryMonth: this.expiryMonth(),
        expiryYear: this.expiryYear(),
        cvv: this.cvv()
      } : undefined,
      bankDetails: this.selectedPaymentMethod() === 'bank-transfer' ? {
        bankName: this.bankName(),
        accountNumber: this.accountNumber(),
        accountName: this.accountName(),
        bankCode: this.bankCode()
      } : undefined,
      mobileMoneyDetails: this.selectedPaymentMethod() === 'mobile-money' ? {
        provider: this.mobileMoneyProvider(),
        phoneNumber: this.mobileMoneyPhone()
      } : undefined,
      walletDetails: this.selectedPaymentMethod() === 'wallet' ? {
        walletId: this.walletId()
      } : undefined
    };

    // Use PaymentService to process payment
    this.paymentService.processPayment(paymentRequest).subscribe({
      next: (apiResponse: any) => {
        const paymentResponse = apiResponse.data;
        if (paymentResponse && paymentResponse.status === 'approved') {
          this.transactionId.set(paymentResponse.transactionId);
          this.paymentSuccess.set(true);

          setTimeout(() => {
            alert(`✅ Payment Successful!\n\nTransaction ID: ${paymentResponse.transactionId}\nHotel: ${this.selectedHotel()!.name}\nTotal: ${this.formatPrice(this.calculateTotalPrice())}\n\nConfirmation email sent to ${this.customerEmail()}`);
            this.closeBooking();
            this.paymentSuccess.set(false);
          }, 1500);
        } else if (paymentResponse) {
          this.paymentError.set(`Payment ${paymentResponse.status}: ${paymentResponse.message}`);
        } else {
          this.paymentError.set('Payment processing failed. Please try again.');
        }
        this.isProcessingPayment.set(false);
      },
      error: () => {
        this.paymentError.set('Payment processing failed. Please try again.');
        this.isProcessingPayment.set(false);
      }
    });
  }

  openReviewModal(hotel: Hotel): void {
    this.selectedHotelForReview.set(hotel);
    this.showReviewModal.set(true);
  }

  closeReviewModal(): void {
    this.showReviewModal.set(false);
    this.selectedHotelForReview.set(null);
    this.reviewRating.set(0);
    this.reviewText.set('');
  }

  submitReview(): void {
    if (this.reviewRating() === 0 || !this.reviewText().trim()) {
      this.toastService.warning('Please provide a rating and review text');
      return;
    }

    console.log('Review submitted:', {
      hotelId: this.selectedHotelForReview()?.id,
      rating: this.reviewRating(),
      text: this.reviewText()
    });

    this.toastService.success('Thank you for your review!');
    this.closeReviewModal();
  }

  toggleAmenity(amenity: string): void {
    const selected = this.selectedAmenities();
    const index = selected.indexOf(amenity);
    if (index > -1) {
      selected.splice(index, 1);
    } else {
      selected.push(amenity);
    }
    this.selectedAmenities.set([...selected]);
    this.currentPage.set(1);
  }

  togglePropertyType(type: string): void {
    const selected = this.selectedPropertyTypes();
    const index = selected.indexOf(type);
    if (index > -1) {
      selected.splice(index, 1);
    } else {
      selected.push(type);
    }
    this.selectedPropertyTypes.set([...selected]);
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.priceRange.set([0, this.maxPrice()]);
    this.minRating.set(0);
    this.selectedAmenities.set([]);
    this.selectedPropertyTypes.set([]);
    this.currentPage.set(1);
    this.queueAvailabilityRefresh();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    document.getElementById('featured-hotels')?.scrollIntoView({ behavior: 'smooth' });
  }

  formatPrice(amount: number): string {
    return this.currencyService.formatPrice(amount);
  }

  getMinDate(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  calculateNightsBetweenDates(checkIn: string, checkOut: string): number {
    if (!checkIn || !checkOut) return 0;
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const nights = (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24);
    return nights > 0 ? nights : 0;
  }

  /**
   * Build a complete image URL from a relative or absolute path
   */
  buildImageUrl(imagePath: string | undefined): string {
    if (!imagePath) return '';
    return apiConfig.buildImageUrl(imagePath);
  }
}
