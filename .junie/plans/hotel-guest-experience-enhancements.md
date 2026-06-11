---
sessionId: session-260602-114105-1sbv
---

# Requirements

### Overview & Goals
Enhance the hotel guest experience by updating the mobile-app navigation, implementing automated personalized communication, improving the food ordering workflow with more granular status tracking and editing capabilities, and ensuring guests are notified of important messages.

### Scope
- **In Scope**:
    - Update stay menu labels and icons in the sidenav and dashboard.
    - Implementation of automated welcome messages via email and in-app chat.
    - Refinement of food ordering statuses to match the specific 5-stage requirement.
    - Addition of "Edit Order" functionality for guests.
    - Browser notifications for guest-side chat.
- **Out of Scope**:
    - Modification of third-party identity verification (Didit).
    - Payment gateway changes.

# Technical Design

### Current Implementation
- The application uses a `CustomerDashboardService` to manage sidenav items.
- Hotel stays have a dedicated `CustomerHotelBookingsComponent` which handles menu, orders, and chat.
- Room service orders are stored as sub-documents within the `Booking` model.
- Backend uses `nodemailer` for emails and Socket.io/SSE for real-time updates.

### Proposed Changes
#### 1. Sidenav & Stay Menu
- **Sidenav Items**: Modify `CustomerDashboardService` to update labels and add `Bar & Beverage Menu` and `Profile Settings`.
- **Labels**:
    - `Airport Shuttle` -> `Airport Transfer Service`
    - `Smart Key` -> `Mobile Room Key`
    - `Room Orders` -> `Track Room Service Orders`
    - `Back to My Stays` -> `Back to my stay` (contextual)

#### 2. Personalized Messaging
- **Logic**: Triggered on `createBooking`.
- **Channels**:
    - **In-app**: Send a message to `VendorChat`.
    - **Email**: Send a HTML email using a new template in `emailService.js`.
- **Content**:
    - "Welcome to [Hotel Name]! Thank you for booking with us. Use your mobile phone to access hotel services, order food and drinks, and track your delivery in real time all from the comfort of your room. Enjoy your stay!"

#### 3. Food Ordering Enhancements
- **Statuses**:
    1. `pending` -> Display as "Order Confirmed"
    2. `confirmed` -> (New) Display as "Order Confirmed"
    3. `preparing` -> Display as "Preparing Your Order"
    4. `ready` -> Display as "Ready for Dispatch"
    5. `en-route` -> (New) Display as "En Route to Your Room"
    6. `delivered` -> Display as "Delivered to Your Room"
- **Edit Logic**: Add a `PUT` endpoint to allow updating order items/notes if status is `pending` or `confirmed`.

#### 4. Real-time Notifications
- **Trigger**: `message-created` event from `ChatRealtimeService`.
- **Action**: Use `BrowserNotificationService` to show a desktop notification if `document.visibilityState !== 'visible'`.

### Data Models / Contracts
#### Booking Model (updated)
```typescript
roomServiceOrders: [{
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'en-route', 'delivered', 'cancelled'],
    default: 'pending'
  },
  // ... other fields
}]
```

#### New Endpoint
- `PUT /hotel-bookings/:bookingId/room-service-orders/:orderId`
    - Payload: `{ items: Array, notes: String }`
    - Checks: Order must exist and status must be `pending` or `confirmed`.

### Architecture Diagram
```mermaid
graph LR
    G[Guest App] -- Place Order --> B[Backend]
    B -- New Order Notification --> V[Vendor App]
    V -- Update Status --> B
    B -- Real-time Update --> G
    B -- Send Email --> SMTP[Email Server]
    B -- Save Msg --> DB[(MongoDB)]
```

# Testing

### Validation Approach
- **Manual Verification**:
    - Verify sidenav items appear with correct labels and icons.
    - Create a booking and verify both email and in-app message are received.
    - Place a food order and verify status transitions on both Guest and Vendor apps.
    - Edit a food order while it's in "Confirmed" status and verify changes.
    - Receive a message from the vendor while the guest tab is inactive and verify browser notification appears.

### Edge Cases
- **Concurrent Edits**: Guest tries to edit an order just as the vendor changes status to "Preparing". (Backend should block this).
- **Notification Permissions**: Guest denies browser notifications. (App should fall back gracefully to in-app badges).
- **Empty Menus**: "Bar & Beverage Menu" requested but no beverage items exist for the hotel.

# Delivery Steps

### ✓ Step 1: Update Sidenav and Stay Menu Navigation
Update the guest-facing navigation and labels.

- Update `CustomerDashboardService` to include new sidenav items: `Bar & Beverage Menu`, `Airport Transfer Service`, `Mobile Room Key`, `Track Room Service Orders`.
- Rename existing items: `Airport Shuttle` -> `Airport Transfer Service`, `Smart Key` -> `Mobile Room Key`, `Room Orders` -> `Track Room Service Orders`.
- Remove `Help & Support` from the `Account` section.
- Add `Profile Settings` to the stay sub-menu.
- Update `CustomerHotelBookingsComponent` to handle the new `bar` menu type and filter items accordingly.

### ✓ Step 2: Implement Automated Welcome Messaging
Implement the automated personalized welcome message.

- Update `backend1/functions/controllers/bookingsController.js`'s `createHotelBookingChat` with the requested personalized message.
- Add `sendGuestWelcomeEmail` to `backend1/functions/services/emailService.js` with the corresponding template.
- Call `sendGuestWelcomeEmail` from `createBooking` in `bookingsController.js`.

### ✓ Step 3: Enhance Food Ordering and Tracking
Update the ordering system with new statuses and editing capabilities.

- Update `Booking` model in `backend1/functions/models/Booking.js` to include `confirmed` and `en-route` in `roomServiceOrders.status`.
- Add `PUT /hotel-bookings/:bookingId/room-service-orders/:orderId` endpoint in `bookingsController.js` to allow editing order items/quantities.
- Update `CustomerHotelBookingsComponent` to display the new status labels and add an "Edit" button for eligible orders.
- Update `HotelFoodOrdersComponent` (Vendor side) to support and transition through the new statuses.

### ✓ Step 4: Add Chat Message Notifications
Add notifications for front desk messages.

- Update `CustomerHotelBookingsComponent` to trigger a `BrowserNotificationService.show()` when a new chat message is received and the app is not in focus.
- Ensure `BrowserNotificationService` is properly initialized and permissions are requested.