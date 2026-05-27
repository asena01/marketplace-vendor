import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotelService } from '../../../../../services/hotel.service';

@Component({
  selector: 'app-hotel-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="p-8 space-y-6">
      <!-- Header -->
      <div class="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-8 text-white shadow-lg">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-3xl font-bold mb-2">Bookings Management</h1>
            <p class="text-blue-100">Manage guest bookings and reservations</p>
          </div>
          <button
            (click)="showAddBookingModal()"
            class="bg-white text-blue-600 font-bold py-2 px-6 rounded-lg hover:bg-blue-50 transition"
          >
            ➕ Add New Booking
          </button>
        </div>
      </div>

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="bg-blue-50 border border-blue-300 text-blue-700 px-4 py-3 rounded-lg">
          <p class="font-semibold">Loading bookings...</p>
        </div>
      }

      <!-- Error State -->
      @if (errorMessage()) {
        <div class="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg">
          <p class="font-semibold">{{ errorMessage() }}</p>
        </div>
      }

      <!-- Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-blue-500">
          <p class="text-slate-600 text-sm font-medium">Total Bookings</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ bookings().length }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-green-500">
          <p class="text-slate-600 text-sm font-medium">Confirmed</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('confirmed') }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-yellow-500">
          <p class="text-slate-600 text-sm font-medium">Pending</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('pending') }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-purple-500">
          <p class="text-slate-600 text-sm font-medium">Checked In</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('checked-in') }}</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-lg shadow-md">
        <input
          type="text"
          [(ngModel)]="searchQuery"
          (keyup)="filterBookings()"
          placeholder="Search by guest name or booking ID..."
          class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
        />
        <select
          [(ngModel)]="filterStatus"
          (change)="filterBookings()"
          class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="checked-in">Checked In</option>
          <option value="checked-out">Checked Out</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          [(ngModel)]="sortBy"
          (change)="filterBookings()"
          class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
        >
          <option value="date-desc">Latest First</option>
          <option value="date-asc">Oldest First</option>
          <option value="name">Guest Name</option>
        </select>
      </div>

      <!-- Bookings Table -->
      <div class="bg-white rounded-lg shadow-md overflow-hidden">
        @if (filteredBookings().length === 0) {
          <div class="p-8 text-center text-slate-500">
            <p class="text-lg font-semibold">No bookings found</p>
            <p class="text-sm mt-1">Create a new booking to get started</p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead class="bg-slate-100 border-b">
                <tr>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Guest Name</th>
                  <!--<th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Booking ID</th>-->
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Room</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Check-in</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Check-out</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Status</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Identity</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Total</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y">
                @for (booking of paginatedBookings(); track booking?._id || $index) {
                  <tr class="hover:bg-slate-50 transition">
                    <td class="px-6 py-4 text-sm text-slate-900 font-medium">
                      {{ booking?.guestName || booking?.guest?.name || booking?.customerName || 'Unknown Guest' }}
                    </td>
                    <!--<td class="px-6 py-4 text-sm text-slate-600">
                      {{ booking.bookingNumber || booking._id?.slice(-6) || 'N/A' }}
                    </td>-->
                    <td class="px-6 py-4 text-sm text-slate-600">
                      {{ booking.roomType || booking.room?.roomType || 'Unknown' }}
                      ({{ booking.roomNumber || booking.room?.roomNumber || 'TBA' }})
                    </td>
                    <td class="px-6 py-4 text-sm text-slate-600">{{ formatDate(booking.checkInDate) }}</td>
                    <td class="px-6 py-4 text-sm text-slate-600">{{ formatDate(booking.checkOutDate) }}</td>
                    <td class="px-6 py-4">
                      <span
                        class="px-3 py-1 rounded-full text-xs font-medium"
                        [ngClass]="getStatusColor(booking.status)"
                      >
                        {{ booking.status | titlecase }}
                      </span>
                    </td>
                    <td class="px-6 py-4">
                      @if (booking.identityVerification && booking.identityVerification.status !== 'not_required') {
                        <div class="flex items-center gap-2">
                          <span
                            class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                            [ngClass]="getIdentityStatusColor(booking.identityVerification.status)"
                          >
                            {{ booking.identityVerification.status?.replace('_', ' ') }}
                          </span>
                          <button (click)="viewIdentityDetails(booking)" class="text-slate-400 hover:text-blue-600 transition" title="View Verification Details">
                            <mat-icon class="text-lg">verified_user</mat-icon>
                          </button>
                        </div>
                      } @else {
                        <span class="text-slate-400 text-xs italic">Not required</span>
                      }
                    </td>
                    <td class="px-6 py-4 text-sm text-slate-900 font-medium">₦{{ booking.totalPrice?.toLocaleString() || '0' }}</td>
                    <td class="px-6 py-4 text-sm">
                      <div class="flex gap-2">
                        <button
                          (click)="editBooking(booking)"
                          class="text-blue-600 hover:text-blue-700 font-medium"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled
                          class="text-red-300 cursor-not-allowed font-medium"
                          title="Deleting bookings is disabled"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (totalPages() > 1) {
            <div class="flex items-center justify-between px-6 py-4 border-t bg-slate-50">
              <p class="text-sm text-slate-500">
                Showing {{ pageStartIndex() + 1 }}-{{ pageEndIndex() }} of {{ filteredBookings().length }} bookings
              </p>
              <div class="flex items-center gap-2">
                <button
                  (click)="goToPage(currentPage - 1)"
                  [disabled]="currentPage === 1"
                  class="px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition"
                >
                  Previous
                </button>
                <span class="text-sm font-medium text-slate-700">Page {{ currentPage }} of {{ totalPages() }}</span>
                <button
                  (click)="goToPage(currentPage + 1)"
                  [disabled]="currentPage === totalPages()"
                  class="px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition"
                >
                  Next
                </button>
              </div>
            </div>
          }
        }
      </div>

      <!-- Add/Edit Booking Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-xl shadow-lg p-8 w-full max-w-2xl max-h-96 overflow-y-auto">
            <h2 class="text-2xl font-bold text-slate-900 mb-6">
              {{ isEditing() ? '✏️ Edit Booking' : '➕ Add New Booking' }}
            </h2>

            <div class="space-y-4">
              <!-- Guest Name -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Guest Name</label>
                <input
                  type="text"
                  [(ngModel)]="formData.customerName"
                  placeholder="Enter guest name"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <!-- Guest Email -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Email</label>
                <input
                  type="email"
                  [(ngModel)]="formData.customerEmail"
                  placeholder="Enter guest email"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <!-- Guest Phone -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Phone</label>
                <input
                  type="tel"
                  [(ngModel)]="formData.customerPhone"
                  placeholder="Enter guest phone"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <!-- Room Number -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Room Number</label>
                <input
                  type="text"
                  [(ngModel)]="formData.roomNumber"
                  placeholder="Enter room number"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <!-- Room Type -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Room Type</label>
                <select
                  [(ngModel)]="formData.roomType"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                >
                  <option value="">Select room type</option>
                  <option value="Single">Single</option>
                  <option value="Double">Double</option>
                  <option value="Suite">Suite</option>
                  <option value="Deluxe">Deluxe</option>
                  <option value="Villa">Villa</option>
                </select>
              </div>

              <!-- Check-in Date -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Check-in Date</label>
                <input
                  type="date"
                  [(ngModel)]="formData.checkInDate"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <!-- Check-out Date -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Check-out Date</label>
                <input
                  type="date"
                  [(ngModel)]="formData.checkOutDate"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <!-- Total Price -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Total Price</label>
                <input
                  type="number"
                  [(ngModel)]="formData.totalPrice"
                  placeholder="Enter total price"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <!-- Status -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Status</label>
                <select
                  [(ngModel)]="formData.status"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="checked-in">Checked In</option>
                  <option value="checked-out">Checked Out</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <!-- Special Requests -->
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-2">Special Requests</label>
                <textarea
                  [(ngModel)]="formData.notes"
                  placeholder="Enter any special requests..."
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
                  rows="3"
                ></textarea>
              </div>
            </div>

            <!-- Buttons -->
            <div class="flex gap-4 mt-6">
              <button
                (click)="saveBooking()"
                class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition"
              >
                {{ isEditing() ? 'Update Booking' : 'Create Booking' }}
              </button>
              <button
                (click)="closeModal()"
                class="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold py-2 px-4 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      }
    </div>

    <!-- Identity Details Modal -->
    @if (showIdentityModal() && selectedBooking()) {
      <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <!-- Modal Header -->
          <div class="px-8 py-6 border-b flex items-center justify-between bg-slate-50">
            <div class="flex items-center gap-4">
              <div>
                <h2 class="text-2xl font-black text-slate-900">Identity Verification Details</h2>
                <p class="text-slate-500 text-sm mt-1">Verification results from Didit automated system</p>
              </div>
              @if (isRefreshingIdentity()) {
                <div class="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-bold animate-pulse">
                  <mat-icon class="text-sm">sync</mat-icon>
                  Refreshing...
                </div>
              }
            </div>
            <button (click)="closeIdentityModal()" class="p-2 hover:bg-slate-200 rounded-full transition">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <!-- Modal Body -->
          <div class="flex-1 overflow-y-auto p-8">
            @let identity = selectedBooking()?.identityVerification;
            
            <div class="grid md:grid-cols-2 gap-8">
              <!-- Summary Card -->
              <div class="space-y-6">
                <div class="p-6 rounded-2xl border bg-slate-50">
                  <h3 class="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Status Summary</h3>
                  <div class="flex items-center gap-4">
                    <div [class]="'h-12 w-12 rounded-full flex items-center justify-center ' + getIdentityStatusColor(identity.status)">
                      <mat-icon>{{ identity.status === 'verified' ? 'check_circle' : 'pending_actions' }}</mat-icon>
                    </div>
                    <div>
                      <p class="text-xl font-bold text-slate-900">{{ identity.status | titlecase }}</p>
                      <p class="text-sm text-slate-500">Provider: {{ identity.provider | titlecase }}</p>
                    </div>
                  </div>
                  @if (identity.failureReason) {
                    <div class="mt-4 p-3 rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs italic">
                      {{ identity.failureReason }}
                    </div>
                  }
                </div>

                <div class="p-6 rounded-2xl border">
                  <h3 class="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Extracted Identity Data</h3>
                  @if (identity.extractedIdentity) {
                    <div class="space-y-4">
                      <div>
                        <p class="text-xs text-slate-500 font-bold uppercase">Full Name</p>
                        <p class="text-lg font-bold text-slate-900">{{ identity.extractedIdentity.fullName || 'Not extracted' }}</p>
                      </div>
                      <div class="grid grid-cols-2 gap-4">
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">Date of Birth</p>
                          <p class="font-bold text-slate-900">{{ identity.extractedIdentity.dateOfBirth || 'N/A' }}</p>
                        </div>
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">ID Number</p>
                          <p class="font-mono font-bold text-slate-900">{{ identity.extractedIdentity.documentNumber || 'N/A' }}</p>
                        </div>
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">Nationality</p>
                          <p class="font-bold text-slate-900">{{ identity.extractedIdentity.nationality || 'N/A' }}</p>
                        </div>
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">Issuing Country</p>
                          <p class="font-bold text-slate-900">{{ identity.extractedIdentity.issuingCountry || 'N/A' }}</p>
                        </div>
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">Expiration Date</p>
                          <p class="font-bold text-slate-900">{{ identity.extractedIdentity.expirationDate || 'N/A' }}</p>
                        </div>
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">Gender</p>
                          <p class="font-bold text-slate-900">{{ identity.extractedIdentity.gender || 'N/A' }}</p>
                        </div>
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">Place of Birth</p>
                          <p class="font-bold text-slate-900">{{ identity.extractedIdentity.placeOfBirth || 'N/A' }}</p>
                        </div>
                        <div>
                          <p class="text-xs text-slate-500 font-bold uppercase">Issuing State</p>
                          <p class="font-bold text-slate-900">{{ identity.extractedIdentity.issuingState || 'N/A' }}</p>
                        </div>
                      </div>
                      <div>
                        <p class="text-xs text-slate-500 font-bold uppercase">Address</p>
                        <p class="text-sm font-bold text-slate-900">{{ identity.extractedIdentity.address || 'N/A' }}</p>
                      </div>
                    </div>
                  } @else {
                    <p class="text-slate-400 italic text-sm text-center py-4">No detailed data extracted yet</p>
                  }
                </div>
              </div>

              <!-- Automated Checks Card -->
              <div class="space-y-6">
                <div class="p-6 rounded-2xl border">
                  <h3 class="text-sm font-black uppercase tracking-widest text-slate-400 mb-4">Automated Checks</h3>
                  @if (identity.checks) {
                    <div class="space-y-6">
                      <!-- OCR Check -->
                      <div class="flex items-start justify-between">
                        <div class="flex gap-3">
                          <div class="p-2 rounded-lg bg-slate-100 text-slate-600">
                            <mat-icon>document_scanner</mat-icon>
                          </div>
                          <div>
                            <p class="font-bold text-slate-900">Document Scan (OCR)</p>
                            <p class="text-xs text-slate-500">Confidience: {{ (identity.checks.ocr?.confidence * 100) | number:'1.0-0' }}%</p>
                          </div>
                        </div>
                        <span [class]="'px-2 py-1 rounded text-[10px] font-black uppercase ' + getIdentityCheckStatusColor(identity.checks.ocr?.status)">
                          {{ identity.checks.ocr?.status }}
                        </span>
                      </div>

                      <!-- Face Match -->
                      <div class="flex items-start justify-between">
                        <div class="flex gap-3">
                          <div class="p-2 rounded-lg bg-slate-100 text-slate-600">
                            <mat-icon>face</mat-icon>
                          </div>
                          <div>
                            <p class="font-bold text-slate-900">Face Match</p>
                            <p class="text-xs text-slate-500">Score: {{ identity.checks.faceMatch?.score }} (Min: {{ identity.checks.faceMatch?.threshold }})</p>
                          </div>
                        </div>
                        <span [class]="'px-2 py-1 rounded text-[10px] font-black uppercase ' + getIdentityCheckStatusColor(identity.checks.faceMatch?.status)">
                          {{ identity.checks.faceMatch?.status }}
                        </span>
                      </div>

                      <!-- Liveness -->
                      <div class="flex items-start justify-between">
                        <div class="flex gap-3">
                          <div class="p-2 rounded-lg bg-slate-100 text-slate-600">
                            <mat-icon>videocam</mat-icon>
                          </div>
                          <div>
                            <p class="font-bold text-slate-900">Liveness Detection</p>
                            <p class="text-xs text-slate-500">Score: {{ identity.checks.liveness?.score }} (Min: {{ identity.checks.liveness?.threshold }})</p>
                          </div>
                        </div>
                        <span [class]="'px-2 py-1 rounded text-[10px] font-black uppercase ' + getIdentityCheckStatusColor(identity.checks.liveness?.status)">
                          {{ identity.checks.liveness?.status }}
                        </span>
                      </div>

                      <!-- AML Screening -->
                      @if (identity.checks.aml) {
                        <div class="flex items-start justify-between">
                          <div class="flex gap-3">
                            <div class="p-2 rounded-lg bg-slate-100 text-slate-600">
                              <mat-icon>security</mat-icon>
                            </div>
                            <div>
                              <p class="font-bold text-slate-900">AML Screening</p>
                              <p class="text-xs text-slate-500">
                                Global Watchlist Check
                                @if (identity.checks.aml.riskScore !== undefined) {
                                  • Risk: {{ identity.checks.aml.riskScore }}%
                                }
                              </p>
                            </div>
                          </div>
                          <span [class]="'px-2 py-1 rounded text-[10px] font-black uppercase ' + getIdentityCheckStatusColor(identity.checks.aml.status)">
                            {{ identity.checks.aml.status }}
                          </span>
                        </div>
                      }

                      <!-- IP Analysis -->
                      @if (identity.checks.ip) {
                        <div class="flex items-start justify-between">
                          <div class="flex gap-3">
                            <div class="p-2 rounded-lg bg-slate-100 text-slate-600">
                              <mat-icon>location_on</mat-icon>
                            </div>
                            <div>
                              <p class="font-bold text-slate-900">IP & Device Security</p>
                              <p class="text-xs text-slate-500">
                                {{ identity.checks.ip.location || 'Location analysis' }}
                                @if (identity.checks.ip.ipAddress) {
                                  • {{ identity.checks.ip.ipAddress }}
                                }
                                @if (identity.checks.ip.isProxy) {
                                  <span class="text-red-500 font-bold ml-1">(! Proxy/VPN)</span>
                                }
                              </p>
                            </div>
                          </div>
                          <span [class]="'px-2 py-1 rounded text-[10px] font-black uppercase ' + getIdentityCheckStatusColor(identity.checks.ip.status)">
                            {{ identity.checks.ip.status }}
                          </span>
                        </div>
                      }
                    </div>
                  } @else {
                    <p class="text-slate-400 italic text-sm text-center py-4">No automated checks results available</p>
                  }
                </div>

                @if (identity.status === 'manual_review' || identity.status === 'submitted' || identity.status === 'rejected') {
                  <div class="p-6 rounded-2xl bg-amber-50 border border-amber-200">
                    <h4 class="text-amber-900 font-black mb-2 flex items-center gap-2">
                      <mat-icon>warning</mat-icon>
                      Staff Action Required
                    </h4>
                    <p class="text-sm text-amber-700 mb-4">
                      The automated checks require manual validation. Please review the guest's physical ID upon arrival and update the status.
                    </p>
                    <div class="flex gap-2">
                      <button (click)="approveIdentity(selectedBooking())" class="flex-1 py-2 bg-emerald-600 text-white rounded-lg font-bold text-xs hover:bg-emerald-700 transition">Approve Identity</button>
                      <button (click)="rejectIdentity(selectedBooking())" class="flex-1 py-2 bg-red-600 text-white rounded-lg font-bold text-xs hover:bg-red-700 transition">Reject Identity</button>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Identity Documents Gallery -->
            @if (identity.document) {
              <div class="mt-8 pt-8 border-t">
                <h3 class="text-sm font-black uppercase tracking-widest text-slate-400 mb-6">Identity Documents Gallery</h3>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <!-- Front Image -->
                  <div class="space-y-2">
                    <p class="text-xs text-slate-500 font-bold uppercase text-center">ID Front</p>
                    <div class="aspect-[3/2] rounded-2xl border overflow-hidden bg-slate-100 flex items-center justify-center relative group">
                      @if (identity.document.idFrontImage || identity.document.passportImage) {
                        <img [src]="identity.document.idFrontImage || identity.document.passportImage" class="w-full h-full object-cover" />
                        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                           <button (click)="openImageViewer(identity.document.idFrontImage || identity.document.passportImage)" class="p-2 bg-white rounded-full text-slate-900 shadow-xl border-0">
                             <mat-icon class="text-sm">visibility</mat-icon>
                           </button>
                        </div>
                      } @else {
                        <mat-icon class="text-slate-300 text-4xl">image_not_supported</mat-icon>
                        <p class="absolute bottom-4 text-[10px] text-slate-400">Not Available</p>
                      }
                    </div>
                  </div>

                  <!-- Back Image -->
                  <div class="space-y-2">
                    <p class="text-xs text-slate-500 font-bold uppercase text-center">ID Back</p>
                    <div class="aspect-[3/2] rounded-2xl border overflow-hidden bg-slate-100 flex items-center justify-center relative group">
                      @if (identity.document.idBackImage) {
                        <img [src]="identity.document.idBackImage" class="w-full h-full object-cover" />
                        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                           <button (click)="openImageViewer(identity.document.idBackImage)" class="p-2 bg-white rounded-full text-slate-900 shadow-xl border-0">
                             <mat-icon class="text-sm">visibility</mat-icon>
                           </button>
                        </div>
                      } @else {
                        <mat-icon class="text-slate-300 text-4xl">image_not_supported</mat-icon>
                        <p class="absolute bottom-4 text-[10px] text-slate-400">Not Available</p>
                      }
                    </div>
                  </div>

                  <!-- Face Image -->
                  <div class="space-y-2">
                    <p class="text-xs text-slate-500 font-bold uppercase text-center">Live Portrait</p>
                    <div class="aspect-[3/2] rounded-2xl border overflow-hidden bg-slate-100 flex items-center justify-center relative group">
                      @if (identity.document.faceImage || (identity.document.selfieVideo && !identity.document.selfieVideo.startsWith('data:video'))) {
                        <img [src]="identity.document.faceImage || identity.document.selfieVideo" class="w-full h-full object-cover" />
                        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                           <button (click)="openImageViewer(identity.document.faceImage || identity.document.selfieVideo)" class="p-2 bg-white rounded-full text-slate-900 shadow-xl border-0">
                             <mat-icon class="text-sm">visibility</mat-icon>
                           </button>
                        </div>
                      } @else if (identity.document.selfieVideo) {
                         <div class="flex flex-col items-center gap-2">
                           <mat-icon class="text-blue-500 text-3xl">videocam</mat-icon>
                           <button (click)="openImageViewer(identity.document.selfieVideo)" class="text-[10px] font-bold text-blue-600 uppercase hover:underline border-0 bg-transparent cursor-pointer">View Video</button>
                         </div>
                      } @else {
                        <mat-icon class="text-slate-300 text-4xl">image_not_supported</mat-icon>
                        <p class="absolute bottom-4 text-[10px] text-slate-400">Not Available</p>
                      }
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>

          <!-- Modal Footer -->
          <div class="px-8 py-4 border-t bg-slate-50 flex justify-end">
            <button (click)="closeIdentityModal()" class="px-6 py-2 bg-slate-950 text-white rounded-xl font-bold hover:bg-slate-800 transition">Close</button>
          </div>
        </div>
      </div>
    }
    <!-- Full-screen Image Viewer Modal -->
    @if (showImageViewer() && selectedImage()) {
      <div class="fixed inset-0 bg-black/90 flex flex-col items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
        <button (click)="closeImageViewer()" class="absolute top-8 right-8 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all border border-white/20 group">
          <mat-icon class="group-hover:rotate-90 transition-transform duration-300">close</mat-icon>
        </button>
        
        <div class="max-w-5xl w-full max-h-[85vh] flex items-center justify-center relative">
          @if (selectedImage()?.includes('.webm') || selectedImage()?.includes('.mp4') || selectedImage()?.startsWith('data:video')) {
            <video [src]="selectedImage()" controls autoplay class="max-w-full max-h-full rounded-lg shadow-2xl"></video>
          } @else {
            <img [src]="selectedImage()" class="max-w-full max-h-full object-contain shadow-2xl rounded-lg animate-in zoom-in-95 duration-300" />
          }
        </div>
        
        <div class="mt-6 flex gap-4">
          <a [href]="selectedImage()" download class="px-6 py-2 bg-white text-slate-900 rounded-full font-bold text-sm flex items-center gap-2 hover:bg-slate-100 transition shadow-lg">
            <mat-icon class="text-sm">download</mat-icon>
            Download
          </a>
          <button (click)="closeImageViewer()" class="px-6 py-2 bg-slate-800 text-white rounded-full font-bold text-sm hover:bg-slate-700 transition shadow-lg border border-slate-600">
            Close
          </button>
        </div>
      </div>
    }
  `,
  styles: []
})
export class HotelBookingsComponent implements OnInit {
  bookings = signal<any[]>([]);
  filteredBookings = signal<any[]>([]);
  paginatedBookings = signal<any[]>([]);
  isLoading = signal(false);
  isRefreshingIdentity = signal(false);
  errorMessage = signal('');
  showModal = signal(false);
  showIdentityModal = signal(false);
  showImageViewer = signal(false);
  selectedImage = signal<string | null>(null);
  isEditing = signal(false);
  selectedBooking = signal<any | null>(null);

  searchQuery = '';
  filterStatus = '';
  sortBy = 'date-desc';
  currentPage = 1;
  readonly itemsPerPage = 10;

  formData: any = {
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    roomNumber: '',
    roomType: '',
    checkInDate: '',
    checkOutDate: '',
    totalPrice: 0,
    status: 'pending',
    notes: ''
  };

  constructor(private hotelService: HotelService) {}

  ngOnInit(): void {
    this.loadBookings();
  }

  loadBookings(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.hotelService.getHotelBookings(1, 100).subscribe({
      next: (response: any) => {
        console.log('📡 Hotel bookings response:', response);

        if (response.status === 'success' && Array.isArray(response.data)) {
          // Transform bookings to match component expectations
          const transformedBookings = response.data.map((booking: any, index: number) => {
            console.log(`\n📝 [Booking ${index}] Raw data:`, JSON.stringify(booking, null, 2));

            // Extract guest name with proper fallbacks
            let guestName = 'Unknown Guest';
            if (booking.guest) {
              if (booking.guest && typeof booking.guest === 'object' && (booking.guest as any).name) {
                guestName = (booking.guest as any).name;
                console.log('   ✅ Guest name found from object:', guestName);
              } else if (typeof booking.guest === 'string') {
                guestName = 'Guest ' + booking.guest.slice(0, 6);
                console.log('   ⚠️ Guest ID found as string:', booking.guest);
              }
            } else {
              console.log('   ❌ No guest data found');
            }

            // Extract room details with proper fallbacks
            let roomNumber = 'TBA';
            let roomType = 'Unknown';
            if (booking.room) {
              if (typeof booking.room === 'object') {
                roomNumber = booking.room.roomNumber || 'TBA';
                roomType = booking.room.roomType || 'Unknown';
                console.log('   ✅ Room found from object:', { roomNumber, roomType });
              } else if (typeof booking.room === 'string') {
                roomNumber = booking.room.slice(0, 6);
                console.log('   ⚠️ Room ID found as string:', booking.room);
              }
            } else {
              console.log('   ❌ No room data found');
            }

            // Handle dates - could be string or Date object
            let checkInDate = booking.checkInDate;
            let checkOutDate = booking.checkOutDate;
            console.log('   📅 Dates:', { checkInDate, checkOutDate, type: typeof checkInDate });

            const transformed = {
              _id: booking._id,
              guest: booking.guest || { name: guestName },
              customerName: guestName,
              room: booking.room || { roomNumber, roomType },
              roomNumber: roomNumber,
              roomType: roomType,
              checkInDate: checkInDate,
              checkOutDate: checkOutDate,
              numberOfNights: booking.numberOfNights || 0,
              totalPrice: booking.totalPrice || 0,
              status: booking.status || 'pending',
              notes: booking.specialRequests || '',
              bookingNumber: booking.bookingNumber || 'N/A',
              ...booking
            };

            console.log('   ✅ Transformed:', transformed);
            return transformed;
          });

          console.log('✅ Loaded and transformed', transformedBookings.length, 'bookings');
          console.log('📊 First booking:', transformedBookings[0]);
          this.bookings.set(transformedBookings);
          this.filterBookings();
        } else {
          console.warn('⚠️ Unexpected response format:', response);
          this.bookings.set([]);
        }
        this.isLoading.set(false);
      },
      error: (error: any) => {
        console.error('❌ Error loading bookings:', error);
        this.errorMessage.set('Failed to load bookings: ' + (error.message || 'Unknown error'));
        this.isLoading.set(false);
      }
    });
  }

  filterBookings(): void {
    let result = [...this.bookings()];

    // Filter by search query
    if (this.searchQuery) {
      result = result.filter(
        b =>
          b.customerName?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          b._id?.includes(this.searchQuery)
      );
    }

    // Filter by status
    if (this.filterStatus) {
      result = result.filter(b => b.status === this.filterStatus);
    }

    // Sort
    result.sort((a, b) => {
      if (this.sortBy === 'date-desc') {
        return new Date(b.checkInDate).getTime() - new Date(a.checkInDate).getTime();
      } else if (this.sortBy === 'date-asc') {
        return new Date(a.checkInDate).getTime() - new Date(b.checkInDate).getTime();
      } else if (this.sortBy === 'name') {
        return (a.customerName || '').localeCompare(b.customerName || '');
      }
      return 0;
    });

    this.filteredBookings.set(result);
    this.currentPage = 1;
    this.updatePaginatedBookings();
  }

  updatePaginatedBookings(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.paginatedBookings.set(this.filteredBookings().slice(start, end));
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredBookings().length / this.itemsPerPage));
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage = page;
    this.updatePaginatedBookings();
  }

  pageStartIndex(): number {
    return (this.currentPage - 1) * this.itemsPerPage;
  }

  pageEndIndex(): number {
    return Math.min(this.pageStartIndex() + this.itemsPerPage, this.filteredBookings().length);
  }

  countByStatus(status: string): number {
    return this.bookings().filter(b => b.status === status).length;
  }

  showAddBookingModal(): void {
    this.isEditing.set(false);
    this.resetFormData();
    this.showModal.set(true);
  }

  editBooking(booking: any): void {
    console.log('📝 Editing booking:', booking);

    // Convert dates to YYYY-MM-DD format for date input
    const checkInDate = this.convertToDateInputFormat(booking.checkInDate);
    const checkOutDate = this.convertToDateInputFormat(booking.checkOutDate);

    console.log('📅 Formatted dates:', { checkInDate, checkOutDate });

    this.formData = {
      _id: booking._id,
      customerName: booking.guestName || booking.guest?.name || booking.customerName || '',
      customerEmail: booking.guest?.email || booking.customerEmail || '',
      customerPhone: booking.guest?.phone || booking.customerPhone || '',
      roomNumber: booking.roomNumber || booking.room?.roomNumber || '',
      roomType: booking.roomType || booking.room?.roomType || '',
      checkInDate: checkInDate,
      checkOutDate: checkOutDate,
      totalPrice: booking.totalPrice || 0,
      status: booking.status || 'pending',
      notes: booking.notes || booking.specialRequests || ''
    };

    console.log('✅ Form data ready:', this.formData);
    this.isEditing.set(true);
    this.showModal.set(true);
  }

  convertToDateInputFormat(dateValue: any): string {
    if (!dateValue) return '';

    try {
      // Handle both string and Date object
      const date = typeof dateValue === 'string' ? new Date(dateValue) : dateValue;

      if (isNaN(date.getTime())) {
        console.warn('⚠️ Invalid date:', dateValue);
        return '';
      }

      // Format as YYYY-MM-DD for date input
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');

      const formatted = `${year}-${month}-${day}`;
      console.log('  Converted', dateValue, '→', formatted);
      return formatted;
    } catch (err) {
      console.error('❌ Error converting date:', err, 'value:', dateValue);
      return '';
    }
  }

  saveBooking(): void {
    if (!this.formData.customerName || !this.formData.checkInDate || !this.formData.checkOutDate) {
      alert('Please fill in all required fields');
      return;
    }

    // Convert dates from YYYY-MM-DD format to ISO string for backend
    const bookingData = {
      ...this.formData,
      checkInDate: new Date(this.formData.checkInDate + 'T00:00:00Z').toISOString(),
      checkOutDate: new Date(this.formData.checkOutDate + 'T00:00:00Z').toISOString()
    };

    console.log('💾 Saving booking:', bookingData);

    if (this.isEditing()) {
      this.hotelService.updateBooking(bookingData._id, bookingData).subscribe({
        next: () => {
          console.log('✅ Booking updated successfully');
          this.loadBookings();
          this.closeModal();
        },
        error: (error: any) => {
          console.error('❌ Error updating booking:', error);
          alert('Failed to update booking: ' + (error.message || 'Unknown error'));
        }
      });
    } else {
      this.hotelService.createBooking(bookingData).subscribe({
        next: () => {
          console.log('✅ Booking created successfully');
          this.loadBookings();
          this.closeModal();
        },
        error: (error: any) => {
          console.error('❌ Error creating booking:', error);
          alert('Failed to create booking: ' + (error.message || 'Unknown error'));
        }
      });
    }
  }

  deleteBooking(bookingId: string): void {
    if (!confirm('Are you sure you want to delete this booking?')) return;

    this.hotelService.deleteBooking(bookingId).subscribe({
      next: () => {
        this.loadBookings();
      },
      error: (error: any) => {
        console.error('Error deleting booking:', error);
        alert('Failed to delete booking');
      }
    });
  }

  closeModal(): void {
    this.showModal.set(false);
    this.resetFormData();
  }

  resetFormData(): void {
    this.formData = {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      roomNumber: '',
      roomType: '',
      checkInDate: '',
      checkOutDate: '',
      totalPrice: 0,
      status: 'pending',
      notes: ''
    };
  }

  formatDate(dateString: any): string {
    try {
      if (!dateString) return 'N/A';

      // Handle both string and Date object
      const date = typeof dateString === 'string' ? new Date(dateString) : dateString;

      if (isNaN(date.getTime())) {
        console.warn('⚠️ Invalid date:', dateString);
        return 'N/A';
      }

      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (err) {
      console.error('❌ Error formatting date:', err, 'input:', dateString);
      return 'N/A';
    }
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      pending: 'bg-yellow-100 text-yellow-700',
      confirmed: 'bg-green-100 text-green-700',
      'checked-in': 'bg-blue-100 text-blue-700',
      'checked-out': 'bg-slate-100 text-slate-700',
      cancelled: 'bg-red-100 text-red-700'
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  }

  getIdentityStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      verified: 'bg-emerald-100 text-emerald-700',
      pending: 'bg-yellow-100 text-yellow-700',
      submitted: 'bg-blue-100 text-blue-700',
      manual_review: 'bg-amber-100 text-amber-700',
      rejected: 'bg-red-100 text-red-700'
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  }

  getIdentityCheckStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      passed: 'bg-emerald-100 text-emerald-700',
      failed: 'bg-red-100 text-red-700',
      manual_review: 'bg-amber-100 text-amber-700',
      pending: 'bg-slate-100 text-slate-500'
    };
    return colors[status] || 'bg-slate-100 text-slate-500';
  }

  viewIdentityDetails(booking: any): void {
    this.selectedBooking.set(booking);
    this.showIdentityModal.set(true);
    this.isRefreshingIdentity.set(true);

    // Fetch latest status from backend to ensure we have the most up-to-date Didit info
    // Passing force=true to ensure we fetch fresh data from Didit API even if local status is unchanged
    this.hotelService.getIdentityVerificationSession(booking._id, undefined, true).subscribe({
      next: (response: any) => {
        this.isRefreshingIdentity.set(false);
        if (response.status === 'success' && response.data) {
          // The response might have verification data in response.data.verification or response.data itself
          const sessionData = response.data.verification || response.data;
          
          if (sessionData) {
            // Update selected booking with fresh data
            const updatedBooking = { 
              ...booking, 
              identityVerification: {
                ...(booking.identityVerification || {}),
                ...sessionData
              }
            };
            this.selectedBooking.set(updatedBooking);
            
            // Update in the main list too
            this.bookings.update(list => {
              const index = list.findIndex(b => b._id === booking._id);
              if (index !== -1) {
                const newList = [...list];
                newList[index] = updatedBooking;
                return newList;
              }
              return list;
            });
            this.filterBookings();
          }
        }
      },
      error: (err) => {
        this.isRefreshingIdentity.set(false);
        console.error('Failed to fetch latest identity status:', err);
      }
    });
  }

  closeIdentityModal(): void {
    this.showIdentityModal.set(false);
    this.selectedBooking.set(null);
  }

  openImageViewer(url: string): void {
    if (!url) return;
    this.selectedImage.set(url);
    this.showImageViewer.set(true);
  }

  closeImageViewer(): void {
    this.showImageViewer.set(false);
    this.selectedImage.set(null);
  }

  approveIdentity(booking: any): void {
    if (!booking) return;
    if (confirm(`Are you sure you want to MANUALLY APPROVE identity for ${booking.customerName}?`)) {
      this.hotelService.reviewGuestIdentity(booking._id, 'approved', 'Manually approved by staff from dashboard').subscribe({
        next: (response: any) => {
          if (response.status === 'success') {
            this.loadBookings();
            this.closeIdentityModal();
          }
        },
        error: (err) => {
          alert('Failed to approve identity: ' + (err.message || 'Unknown error'));
        }
      });
    }
  }

  rejectIdentity(booking: any): void {
    if (!booking) return;
    const reason = prompt('Please enter the reason for rejection:', 'Physical ID check failed or did not match.');
    if (reason === null) return;

    this.hotelService.reviewGuestIdentity(booking._id, 'rejected', reason).subscribe({
      next: (response: any) => {
        if (response.status === 'success') {
          this.loadBookings();
          this.closeIdentityModal();
        }
      },
      error: (err) => {
        alert('Failed to reject identity: ' + (err.message || 'Unknown error'));
      }
    });
  }
}
