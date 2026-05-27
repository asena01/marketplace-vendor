import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { ShoppingComponent } from './pages/shopping/shopping.component';
import { HotelsComponent } from './pages/hotels/hotels.component';
import { FoodComponent } from './pages/food/food.component';
import { ServicesComponent } from './pages/services/services.component';
import { ToursComponent } from './pages/tours/tours.component';
import { TourDetailComponent } from './pages/tours/tour-detail/tour-detail.component';
import { ServiceDetailComponent } from './pages/services/service-detail/service-detail.component';
import { FurnitureComponent } from './pages/furniture/furniture.component';
import { HairComponent } from './pages/hair/hair.component';
import { PetsComponent } from './pages/pets/pets.component';
import { GymComponent } from './pages/gym/gym.component';
import { DeliveryComponent } from './pages/delivery/delivery.component';
import { DeliveryNewComponent } from './pages/delivery/delivery-new.component';
import { SignupComponent } from './pages/auth/signup/signup.component';
import { ToursSignupComponent } from './pages/auth/tours-signup/tours-signup.component';
import { LoginComponent } from './pages/auth/login/login.component';
import { ForgotPasswordComponent } from './pages/auth/forgot-password/forgot-password.component';
import { VendorDashboardComponent } from './pages/vendors/dashboard/vendor-dashboard.component';
import { VendorLoginComponent } from './pages/auth/vendor-login/vendor-login.component';
import { AdminDashboardComponent } from './pages/admin/admin-dashboard/admin-dashboard.component';
import { AdminHotelDetailComponent } from './pages/admin/admin-vendors/admin-hotel-detail.component';
import { VendorDetailComponent } from './pages/admin/admin-vendors/vendor-detail.component';
import { DeliveryDashboardComponent } from './pages/delivery/delivery-dashboard/delivery-dashboard.component';
import { CustomerDashboardComponent } from './pages/customer/customer-dashboard/customer-dashboard.component';
import { CustomerOverviewComponent } from './pages/customer/customer-dashboard/customer-overview.component';
import { CustomerHotelBookingsComponent } from './pages/customer/customer-hotel-bookings/customer-hotel-bookings.component';
import { CustomerFoodOrdersComponent } from './pages/customer/customer-food-orders/customer-food-orders.component';
import { CustomerShoppingComponent } from './pages/customer/customer-shopping/customer-shopping.component';
import { CustomerToursBookingsComponent } from './pages/customer/customer-tours-bookings/customer-tours-bookings.component';
import { CustomerServicesBookingsComponent } from './pages/customer/customer-services-bookings/customer-services-bookings.component';
import { CustomerProfileComponent } from './pages/customer/customer-profile/customer-profile.component';
import { HotelDashboardComponent } from './pages/vendors/dashboards/hotel-dashboard/hotel-dashboard.component';
import { RestaurantDashboardComponent } from './pages/vendors/dashboards/restaurant-dashboard/restaurant-dashboard.component';
import { RetailDashboardComponent } from './pages/vendors/dashboards/retail-dashboard/retail-dashboard.component';
import { ServiceDashboardComponent } from './pages/vendors/dashboards/service-dashboard/service-dashboard.component';
import { ToursDashboardComponent } from './pages/vendors/dashboards/tours-dashboard/tours-dashboard.component';
import { ToursDashboardToursComponent } from './pages/vendors/dashboards/tours-dashboard/tours/tours.component';
import { ToursBookingsComponent } from './pages/vendors/dashboards/tours-dashboard/bookings/bookings.component';
import { ToursGuidesComponent } from './pages/vendors/dashboards/tours-dashboard/guides/guides.component';
import { ToursItinerariesComponent } from './pages/vendors/dashboards/tours-dashboard/itineraries/itineraries.component';
import { ToursReportsComponent } from './pages/vendors/dashboards/tours-dashboard/reports/reports.component';
import { FinanceComponent } from './pages/vendors/dashboards/shared/finance/finance.component';
import { HotelDevicesComponent } from './pages/vendors/dashboards/hotel-dashboard/devices/devices.component';
import { AvailabilityCalendarComponent } from './pages/vendors/dashboards/hotel-dashboard/availability-calendar/availability-calendar.component';
import { PricingComponent } from './pages/vendors/dashboards/hotel-dashboard/pricing/pricing.component';
import { HotelRoomsComponent } from './pages/vendors/dashboards/hotel-dashboard/rooms/rooms.component';
import { HotelStaffComponent } from './pages/vendors/dashboards/hotel-dashboard/staff/staff.component';
import { HotelNotificationsComponent } from './pages/vendors/dashboards/hotel-dashboard/notifications/notifications.component';
import { HotelReviewsComponent } from './pages/vendors/dashboards/hotel-dashboard/reviews/reviews.component';
import { HotelBookingsComponent } from './pages/vendors/dashboards/hotel-dashboard/bookings/bookings.component';
import { HotelProfileComponent } from './pages/vendors/dashboards/hotel-dashboard/profile/profile.component';
import { HotelFoodDeliveryComponent } from './pages/vendors/dashboards/hotel-dashboard/food-delivery/food-delivery.component';
import { HotelDrinkOrdersComponent } from './pages/vendors/dashboards/hotel-dashboard/drink-orders/drink-orders.component';
import { HotelDrinkMenuComponent } from './pages/vendors/dashboards/hotel-dashboard/drink-menu/drink-menu.component';
import { RestaurantMenuComponent } from './pages/vendors/dashboards/restaurant-dashboard/menu/menu.component';
import { RestaurantOrdersComponent } from './pages/vendors/dashboards/restaurant-dashboard/orders/orders.component';
import { DeliveryOrdersComponent } from './pages/vendors/dashboards/restaurant-dashboard/delivery-orders/delivery-orders.component';
import { DriversComponent } from './pages/vendors/dashboards/restaurant-dashboard/drivers/drivers.component';
import { DriverTrackingComponent } from './pages/vendors/dashboards/restaurant-dashboard/driver-tracking/driver-tracking.component';
import { DeliveryAnalyticsComponent } from './pages/vendors/dashboards/restaurant-dashboard/delivery-analytics/delivery-analytics.component';
import { DeliverySupportComponent } from './pages/vendors/dashboards/restaurant-dashboard/delivery-support/delivery-support.component';
import { DeliveryIntegrationsComponent } from './pages/vendors/dashboards/restaurant-dashboard/delivery-integrations/delivery-integrations.component';
import { DeliveryTrackingMonitorComponent } from './pages/vendors/dashboards/restaurant-dashboard/delivery-tracking-monitor/delivery-tracking-monitor.component';
import { RetailProductsComponent } from './pages/vendors/dashboards/retail-dashboard/products/products.component';
import { RetailInventoryComponent } from './pages/vendors/dashboards/retail-dashboard/inventory/inventory.component';
import { RetailCustomersComponent } from './pages/vendors/dashboards/retail-dashboard/customers/customers.component';
import { RetailNotificationsComponent } from './pages/vendors/dashboards/retail-dashboard/notifications/notifications.component';
import { RetailShippingComponent } from './pages/vendors/dashboards/retail-dashboard/shipping/shipping.component';
import { RetailDeliveryIntegrationsComponent } from './pages/vendors/dashboards/retail-dashboard/delivery-integrations/delivery-integrations.component';
import { RetailDeliveryTrackingComponent } from './pages/vendors/dashboards/retail-dashboard/delivery-tracking/delivery-tracking.component';
import { OrdersComponent } from './pages/vendors/dashboards/retail-dashboard/orders/orders.component';
import { PaymentsComponent } from './pages/vendors/dashboards/retail-dashboard/payments/payments.component';
import { ReturnsComponent } from './pages/vendors/dashboards/retail-dashboard/returns/returns.component';
import { ReviewManagementComponent } from './pages/vendors/dashboards/shared/review-management/review-management.component';
import { IncidentManagementComponent } from './pages/vendors/dashboards/shared/incident-management/incident-management.component';
import { ProfileSettingsComponent } from './pages/vendors/dashboards/shared/profile-settings/profile-settings.component';
import { ServiceAppointmentsComponent } from './pages/vendors/dashboards/service-dashboard/appointments/appointments.component';
import { ServiceServicesComponent } from './pages/vendors/dashboards/service-dashboard/services/services.component';
import { ServiceStaffComponent } from './pages/vendors/dashboards/service-dashboard/staff/staff.component';
import { ServiceClientsComponent } from './pages/vendors/dashboards/service-dashboard/clients/clients.component';
import { ServiceReportsComponent } from './pages/vendors/dashboards/service-dashboard/reports/reports.component';
import { ServiceNotificationsComponent } from './pages/vendors/dashboards/service-dashboard/notifications/notifications.component';
import { SmartLockUnlockComponent } from './pages/smart-lock/unlock.component';
import { BookingConfirmationComponent } from './pages/customer/booking-confirmation.component';
import { MobileAppComponent } from './pages/mobile-app/mobile-app.component';
import { RoomDeviceAssignmentComponent } from './pages/vendors/dashboards/hotel-dashboard/room-device-assignment/room-device-assignment.component';
import { DeviceAssignmentManagerComponent } from './pages/admin/admin-dashboard/device-assignment-manager/device-assignment-manager.component';
import { RevenueComponent } from './pages/vendors/dashboards/hotel-dashboard/revenue/revenue.component';
import { StaffLogsComponent } from './pages/vendors/dashboards/hotel-dashboard/staff-logs/staff-logs.component';
import { PreCheckinComponent } from './pages/vendors/dashboards/hotel-dashboard/pre-checkin/pre-checkin.component';
import { AnalyticsComponent } from './pages/vendors/dashboards/hotel-dashboard/analytics/analytics.component';
import { HotelChatCenterComponent } from './pages/vendors/dashboards/hotel-dashboard/chat-center/chat-center.component';
import { StaffLoginComponent } from './pages/staff/staff-login.component';
import { StaffDashboardComponent } from './pages/staff/staff-dashboard.component';
import { StaffMyScheduleComponent } from './pages/staff/staff-my-schedule.component';
import { StaffMyTasksComponent } from './pages/staff/staff-my-tasks.component';
import { StaffTimesheetComponent } from './pages/staff/staff-timesheet.component';
import { StaffProfileComponent } from './pages/staff/staff-profile.component';
import { StaffAccessOverviewComponent } from './pages/staff/staff-access-overview.component';
import { StaffGuestsComponent } from './pages/staff/staff-guests.component';
import { HotelFoodOrdersComponent } from './pages/vendors/dashboards/hotel-dashboard/food-orders/food-orders.component';
import { HotelFoodMenuComponent } from './pages/vendors/dashboards/hotel-dashboard/food-menu/food-menu.component';
import { HotelServicesComponent } from './pages/vendors/dashboards/hotel-dashboard/services/services.component';
import { VendorGuard } from './guards/vendor.guard';
import { AdminGuard } from './guards/admin.guard';
import { PermissionGuard, PermissionsGuard, RoleGuard, RolesGuard, StaffRouteGuard } from './guards/permission.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'staff-login', component: StaffLoginComponent },
  { path: 'vendor-login', component: VendorLoginComponent },
  { 
    path: 'customer-dashboard', 
    component: CustomerDashboardComponent,
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      { path: 'overview', component: CustomerOverviewComponent },
      { path: 'hotels', component: CustomerHotelBookingsComponent },
      { path: 'food', component: CustomerFoodOrdersComponent },
      { path: 'shopping', component: CustomerShoppingComponent },
      { path: 'tours', component: CustomerToursBookingsComponent },
      { path: 'services', component: CustomerServicesBookingsComponent },
      { path: 'profile', component: CustomerProfileComponent }
    ]
  },
  { path: 'mobile-app', component: MobileAppComponent },
  { path: 'mobile-checkin/:hotelId/:bookingId', component: MobileAppComponent },
  {
    path: 'staff-dashboard',
    component: StaffDashboardComponent,
    children: [
      { path: '', redirectTo: 'my-schedule', pathMatch: 'full' },
      { path: 'overview', component: StaffAccessOverviewComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['overview'] } },
      { path: 'bookings', component: HotelBookingsComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['bookings'] } },
      { path: 'rooms', component: HotelRoomsComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['rooms'] } },
      { path: 'guests', component: StaffGuestsComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['guests'] } },
      { path: 'pre-checkin', component: PreCheckinComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['pre-checkin'] } },
      { path: 'food-orders', component: HotelFoodOrdersComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['food-orders'] } },
      { path: 'food-menu', component: HotelFoodMenuComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['food-menu'] } },
      { path: 'services', component: HotelServicesComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['services'] } },
      { path: 'chat', component: HotelChatCenterComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['chat'] } },
      { path: 'my-schedule', component: StaffMyScheduleComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['my-schedule'] } },
      { path: 'my-tasks', component: StaffMyTasksComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['my-tasks'] } },
      { path: 'timesheet', component: StaffTimesheetComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['timesheet'] } },
      { path: 'profile', component: StaffProfileComponent, canActivate: [StaffRouteGuard], data: { staffModules: ['profile'] } },
      { path: 'access', component: StaffAccessOverviewComponent, canActivate: [StaffRouteGuard] }
    ]
  },
  {
    path: 'admin-dashboard/hotels/:vendorId',
    component: AdminHotelDetailComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'admin-dashboard',
    component: AdminDashboardComponent,
    canActivate: [AdminGuard],
    children: [
      { path: 'device-assignment', component: DeviceAssignmentManagerComponent }
    ]
  },
  { path: 'vendor-detail/:id', component: VendorDetailComponent, canActivate: [AdminGuard] },
  { path: 'delivery-dashboard', component: DeliveryDashboardComponent, canActivate: [VendorGuard] },
  // Hotel Dashboard Routes
  {
    path: 'hotel-dashboard',
    component: HotelDashboardComponent,
    canActivate: [VendorGuard],
    children: [
      { path: 'calendar', component: AvailabilityCalendarComponent },
      { path: 'pricing', component: PricingComponent },
      { path: 'devices', component: HotelDevicesComponent },
      { path: 'room-device-assignment', component: RoomDeviceAssignmentComponent },
      { path: 'rooms', component: HotelRoomsComponent },
      { path: 'staff', component: HotelStaffComponent },
      { path: 'bookings', component: HotelBookingsComponent },
      { path: 'revenue', component: RevenueComponent },
      { path: 'staff-logs', component: StaffLogsComponent },
      { path: 'pre-checkin', component: PreCheckinComponent },
      { path: 'analytics', component: AnalyticsComponent },
      { path: 'chat-center', component: HotelChatCenterComponent },
      { path: 'food-orders', component: HotelFoodOrdersComponent },
      { path: 'food-menu', component: HotelFoodMenuComponent },
      { path: 'services', component: HotelServicesComponent },
      { path: 'food-delivery', component: HotelFoodDeliveryComponent },
      { path: 'drink-orders', component: HotelDrinkOrdersComponent },
      { path: 'drink-menu', component: HotelDrinkMenuComponent },
      { path: 'notifications', component: HotelNotificationsComponent },
      { path: 'reviews', component: HotelReviewsComponent },
      { path: 'incidents', component: IncidentManagementComponent },
      { path: 'finance', component: FinanceComponent },
      { path: 'settings', component: HotelProfileComponent }
    ]
  },
  // Restaurant Dashboard Routes
  {
    path: 'restaurant-dashboard',
    component: RestaurantDashboardComponent,
    canActivate: [VendorGuard],
    children: [
      { path: 'menu', component: RestaurantMenuComponent },
      { path: 'orders', component: RestaurantOrdersComponent },
      { path: 'delivery-orders', component: DeliveryOrdersComponent },
      { path: 'drivers', component: DriversComponent },
      { path: 'driver-tracking', component: DriverTrackingComponent },
      { path: 'delivery-analytics', component: DeliveryAnalyticsComponent },
      { path: 'delivery-support', component: DeliverySupportComponent },
      { path: 'delivery-integrations', component: DeliveryIntegrationsComponent },
      { path: 'delivery-tracking', component: DeliveryTrackingMonitorComponent },
      { path: 'reviews', component: ReviewManagementComponent },
      { path: 'incidents', component: IncidentManagementComponent },
      { path: 'finance', component: FinanceComponent },
      { path: 'settings', component: ProfileSettingsComponent }
    ]
  },
  // Retail Dashboard Routes
  {
    path: 'retail-dashboard',
    component: RetailDashboardComponent,
    canActivate: [VendorGuard],
    children: [
      { path: 'products', component: RetailProductsComponent },
      { path: 'inventory', component: RetailInventoryComponent },
      { path: 'orders', component: OrdersComponent },
      { path: 'payments', component: PaymentsComponent },
      { path: 'returns', component: ReturnsComponent },
      { path: 'customers', component: RetailCustomersComponent },
      { path: 'notifications', component: RetailNotificationsComponent },
      { path: 'shipping', component: RetailShippingComponent },
      { path: 'delivery-integrations', component: RetailDeliveryIntegrationsComponent },
      { path: 'delivery-tracking', component: RetailDeliveryTrackingComponent },
      { path: 'reviews', component: ReviewManagementComponent },
      { path: 'incidents', component: IncidentManagementComponent },
      { path: 'finance', component: FinanceComponent },
      { path: 'settings', component: ProfileSettingsComponent }
    ]
  },
  // Service Dashboard Routes
  {
    path: 'service-dashboard',
    component: ServiceDashboardComponent,
    canActivate: [VendorGuard],
    children: [
      { path: 'appointments', component: ServiceAppointmentsComponent },
      { path: 'services', component: ServiceServicesComponent },
      { path: 'staff', component: ServiceStaffComponent },
      { path: 'clients', component: ServiceClientsComponent },
      { path: 'reviews', component: ReviewManagementComponent },
      { path: 'incidents', component: IncidentManagementComponent },
      { path: 'reports', component: ServiceReportsComponent },
      { path: 'notifications', component: ServiceNotificationsComponent },
      { path: 'finance', component: FinanceComponent },
      { path: 'settings', component: ProfileSettingsComponent }
    ]
  },
  // Tours Dashboard Routes
  {
    path: 'tours-dashboard',
    component: ToursDashboardComponent,
    canActivate: [VendorGuard],
    children: [
      { path: 'tours', component: ToursDashboardToursComponent },
      { path: 'bookings', component: ToursBookingsComponent },
      { path: 'guides', component: ToursGuidesComponent },
      { path: 'itineraries', component: ToursItinerariesComponent },
      { path: 'reports', component: ToursReportsComponent },
      { path: 'reviews', component: ReviewManagementComponent },
      { path: 'incidents', component: IncidentManagementComponent },
      { path: 'finance', component: FinanceComponent },
      { path: 'settings', component: ProfileSettingsComponent }
    ]
  },
  { path: 'signup', component: SignupComponent },
  { path: 'tours-signup', component: ToursSignupComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'shopping', component: ShoppingComponent },
  { path: 'hotels', component: HotelsComponent },
  { path: 'food', component: FoodComponent },
  { path: 'services', component: ServicesComponent },
  { path: 'services/:id', component: ServiceDetailComponent },
  { path: 'tours', component: ToursComponent },
  { path: 'tours/:id', component: TourDetailComponent },
  { path: 'delivery', component: DeliveryNewComponent },
  { path: 'furniture', component: FurnitureComponent },
  { path: 'hair', component: HairComponent },
  { path: 'pets', component: PetsComponent },
  { path: 'gym', component: GymComponent },
  { path: 'vendor-dashboard/:vendorType', component: VendorDashboardComponent, canActivate: [VendorGuard] },
  { path: 'vendor-dashboard/:vendorType/:page', component: VendorDashboardComponent, canActivate: [VendorGuard] },
  // Smart Lock Routes
  { path: 'unlock', component: SmartLockUnlockComponent },
  { path: 'booking-confirmation/:bookingId', component: BookingConfirmationComponent },
];
