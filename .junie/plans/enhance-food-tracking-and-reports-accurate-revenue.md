---
sessionId: session-260429-113932-m06w
isActive: true
---

# Requirements

### Overview & Goals
The goal of this task is to improve the food order tracking system, fix inaccuracies in income reports, and enhance the display and management of in-house services (laundry, spa, etc.).

### Scope
- **Food Ordering**: Implement a real-time tracking flow: Pending -> Preparing -> Ready -> Dispatched -> Delivered.
- **Income Reports**: Fix the "total sum" issue by adding date range filtering to the admin dashboard.
- **Order Details**: Ensure every food/drink order has a visible timestamp and real-time status updates.
- **Inhouse Services**: Improve the display of hotel services like laundry (clothes items) and ensure costs are easily editable and visible.

### User Stories
- **As a Chef**, I want to click buttons for "Ready" and "Dispatch" so the guest knows the exact status of their order.
- **As a Guest**, I want to see real-time updates of my food order and mark it as "Delivered" when I receive it.
- **As an Admin**, I want to filter income reports by date so I can see accurate revenue for specific periods.
- **As a Hotel Manager**, I want to manage the costs of laundry and spa services easily.

# Technical Design

### Current Implementation
- Food orders use HTTP polling or manual refresh to update statuses.
- Revenue reports sum all "completed" transactions without date filtering.
- In-house services have categories but lack specific default items for laundry.

### Proposed Changes

#### 1. Real-time Order Tracking
- **Backend**:
  - Update `RestaurantOrder` and `FoodOrder` schemas to include `dispatched` status and transition timestamps (`readyAt`, `dispatchedAt`, `deliveredAt`).
  - Integrate Socket.io in status update controllers to emit events to specific customers and vendors.
- **Frontend**:
  - Implement `TrackingRealtimeService` using `socket.io-client`.
  - Update `RestaurantOrdersComponent` and `CustomerFoodOrdersComponent` to listen for `order-updated` events.
  - Add "Ready", "Dispatch", and "Delivered" actions to the Chef's order management view.

#### 2. Accurate Income Reports
- **Frontend**:
  - Add date range filters (Start/End Date) to `AdminOverviewComponent`.
  - Pass these filters to `AdminService.getStats()`.
- **Backend**:
  - Update `router.get('/analytics/stats')` in `admin.js` to accept `startDate` and `endDate` query parameters.
  - Use these dates in the MongoDB aggregation pipeline for `PaymentTransaction`.

#### 3. In-house Services & Spa
- **Defaults**: Pre-populate the "Laundry" category with items like "Pants", "Shirts", and "Shorts" in the `applyCategoryDefaults` method of `HotelServicesComponent`.
- **UI**: Ensure the price is prominently displayed in the guest's "Stay Menu" view within `CustomerHotelBookingsComponent`.

### File Structure
- `src/app/services/tracking-realtime.service.ts` (New)
- `src/app/pages/vendors/dashboards/restaurant-dashboard/orders/orders.component.ts` (Modified)
- `src/app/pages/customer/customer-food-orders/customer-food-orders.component.ts` (Modified)
- `src/app/pages/admin/admin-overview/admin-overview.component.ts` (Modified)
- `backend1/functions/routes/admin.js` (Modified)
- `backend1/functions/routes/restaurants.js` (Modified)
- `backend1/functions/controllers/foodOrdersController.js` (Modified)

### Architecture Diagram
```mermaid
graph TD
    Chef[Chef Dashboard] -->|Update Status: Ready/Dispatch| API[Backend API]
    API -->|Save to DB| DB[(MongoDB)]
    API -->|Emit Socket Event| Socket[Socket.io Server]
    Socket -->|Real-time Update| Guest[Guest Dashboard]
    Guest -->|Update Status: Delivered| API
```

# Testing

### Validation Approach
- **Food Tracking**:
  - Verify that clicking "Ready" on the Chef dashboard immediately updates the Guest dashboard to "Ready".
  - Verify that "Dispatch" updates the status to "Dispatched".
  - Verify that "Delivered" works from both sides and stops the tracking flow.
- **Income Reports**:
  - Select a date range (e.g., yesterday) and verify the total revenue only includes transactions from that day.
- **Services**:
  - Check the Laundry category in the Hotel dashboard and ensure default clothes items can be configured.
  - Verify the guest sees the updated prices for Spa/Massage services.

# Delivery Steps

### ✓ Step 1: Implement Real-time Order Tracking Backend and Services
- Add `dispatched` to the `status` enum in `RestaurantOrder`, `FoodOrder`, and `Order` interfaces/schemas.
- Add timestamps for each status transition (e.g., `readyAt`, `dispatchedAt`).
- Implement `emitOrderUpdate` in a new or existing backend socket service (like `chatSocketService.js`).
- Add socket emissions in `updateFoodOrderStatus` and the restaurant order status update route.
- Create `TrackingRealtimeService` in the frontend to listen for these updates.

### ✓ Step 2: Enhance Chef and Guest Dashboards for Food Tracking
- Add "Ready", "Dispatch", and "Delivered" buttons to the `RestaurantOrdersComponent` template.
- Connect these buttons to the `updateOrderStatus` method.
- Update `CustomerFoodOrdersComponent` to include a "Mark as Delivered" button for the guest.
- Ensure the guest dashboard reflects status changes in real-time using the new socket service.
- Display `orderTime` and status transition timestamps in the order details view.

### ✓ Step 3: Fix Income Reports with Date Range Filtering
- Add `startDate` and `endDate` signals to `AdminOverviewComponent`.
- Implement a date range picker or simple date inputs in the Admin Dashboard UI.
- Update `AdminService.getStats()` to accept date parameters.
- Modify backend `/analytics/stats` and `/analytics/revenue-by-type` to filter `PaymentTransaction` by the provided date range.

### * Step 4: Improve Inhouse Services and Massage/Spa Display
- Update `applyCategoryDefaults` in `HotelServicesComponent` to include default items for Laundry (pants, shirts, shorts).
- Ensure the cost display in `CustomerHotelBookingsComponent` is clear and matches the price set by the hotel.
- Verify that hotel admins can easily edit service costs and the changes reflect immediately for guests.