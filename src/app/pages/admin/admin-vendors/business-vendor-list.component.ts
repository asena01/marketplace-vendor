import { Component, OnInit, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-business-vendor-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <section class="rounded-[28px] bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 px-6 py-7 text-white shadow-xl">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-2xl">
            <p class="text-xs font-bold uppercase tracking-[0.24em] text-blue-200">Admin Workspace</p>
            <div class="mt-3 flex items-center gap-3">
              <div [class]="'flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 backdrop-blur ' + getCategoryColor()">
                <span class="material-icons text-2xl">{{ getCategoryIcon() }}</span>
              </div>
              <div>
                <h2 class="text-3xl font-black tracking-tight">{{ getCategoryLabel() }}</h2>
                <p class="mt-1 text-sm text-slate-200">
                  Review operators, check partner health, and expand rows for operational detail.
                </p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-100">Partners</p>
              <p class="mt-2 text-2xl font-black">{{ vendors().length }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-100">Active</p>
              <p class="mt-2 text-2xl font-black">{{ getStatusCount('active') }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-100">Pending</p>
              <p class="mt-2 text-2xl font-black">{{ getStatusCount('pending') }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-100">Suspended</p>
              <p class="mt-2 text-2xl font-black">{{ getStatusCount('suspended') }}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex flex-col gap-3 lg:flex-row">
          <label class="flex-1">
            <span class="mb-2 block text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Search {{ getCategoryLabel() }}</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (ngModelChange)="filterVendors()"
              placeholder="Search by name, email, or phone"
              class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white"
            />
          </label>
          <label class="w-full lg:max-w-xs">
            <span class="mb-2 block text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Status</span>
            <select
              [(ngModel)]="selectedStatus"
              (ngModelChange)="filterVendors()"
              class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>
        </div>
      </section>

      @if (filteredVendors().length === 0) {
        <div class="rounded-[24px] border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <span class="material-icons">{{ getCategoryIcon() }}</span>
          </div>
          <h3 class="mt-5 text-xl font-black tracking-tight text-slate-900">No vendors match this view</h3>
          <p class="mt-2 text-sm text-slate-500">
            @if (vendors().length === 0) {
              No {{ getCategoryLabel() | lowercase }} vendors have registered yet.
            } @else {
              Adjust the search or status filter to find a partner.
            }
          </p>
        </div>
      } @else {
        <section class="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200">
              <thead class="bg-slate-50">
                <tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                  <th class="px-6 py-4">{{ getCategorySingularLabel() }}</th>
                  <th class="px-6 py-4">Contact</th>
                  <th class="px-6 py-4">Health</th>
                  <th class="px-6 py-4">Joined</th>
                  <th class="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 bg-white">
                @for (vendor of filteredVendors(); track vendor._id) {
                  <tr class="transition hover:bg-slate-50/80">
                    <td class="px-6 py-5">
                      <div class="flex items-center gap-4">
                        <div [class]="'flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 ' + getCategoryColor()">
                          <span class="material-icons">{{ getCategoryIcon() }}</span>
                        </div>
                        <div>
                          <p class="text-sm font-bold text-slate-900">{{ vendor.name }}</p>
                          <p class="mt-1 text-xs font-medium text-slate-500">{{ vendor.vendorType || getCategorySingularLabel() }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="px-6 py-5">
                      <p class="text-sm font-semibold text-slate-900">{{ vendor.email || 'No email' }}</p>
                      <p class="mt-1 text-xs text-slate-500">{{ vendor.phone || 'No phone' }}</p>
                    </td>
                    <td class="px-6 py-5">
                      <div class="flex flex-wrap items-center gap-2">
                        <span [class]="'inline-flex rounded-full px-3 py-1 text-xs font-bold ' + getStatusBadgeClass(vendor.status)">
                          {{ vendor.status || 'unknown' }}
                        </span>
                        <span [class]="'inline-flex rounded-full px-3 py-1 text-xs font-bold ' + getKycBadgeClass(vendor.kycStatus)">
                          KYC {{ vendor.kycStatus || 'n/a' }}
                        </span>
                      </div>
                      <p class="mt-2 text-xs font-medium text-slate-500">Rating {{ vendor.rating || 0 }}/5</p>
                    </td>
                    <td class="px-6 py-5">
                      <p class="text-sm font-semibold text-slate-900">{{ vendor.createdAt ? (vendor.createdAt | date:'mediumDate') : 'N/A' }}</p>
                      <p class="mt-1 text-xs text-slate-500">{{ vendor.createdAt ? (vendor.createdAt | date:'shortTime') : '' }}</p>
                    </td>
                    <td class="px-6 py-5 text-right">
                      <button
                        (click)="toggleVendorDetails(vendor._id)"
                        class="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600"
                      >
                        {{ expandedVendor() === vendor._id ? 'Hide Details' : 'Open Workspace' }}
                        <span class="material-icons text-base transition-transform" [style.transform]="expandedVendor() === vendor._id ? 'rotate(180deg)' : 'rotate(0deg)'">
                          expand_more
                        </span>
                      </button>
                    </td>
                  </tr>
                  @if (expandedVendor() === vendor._id) {
                    <tr class="bg-slate-50">
                      <td colspan="5" class="px-0 py-0">
                        <div class="border-t border-slate-200 bg-slate-50">
                          <div class="grid grid-cols-1 gap-4 border-b border-slate-200 px-6 py-4 sm:grid-cols-2 xl:grid-cols-4">
                            <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                              <p class="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Phone</p>
                              <p class="mt-2 text-sm font-semibold text-slate-900">{{ vendor.phone || 'N/A' }}</p>
                            </div>
                            <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                              <p class="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">KYC Status</p>
                              <div class="mt-2">
                                <span [class]="'inline-flex rounded-full px-3 py-1 text-xs font-bold ' + getKycBadgeClass(vendor.kycStatus)">
                                  {{ vendor.kycStatus || 'N/A' }}
                                </span>
                              </div>
                            </div>
                            <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                              <p class="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Rating</p>
                              <div class="mt-2 flex items-center gap-1">
                                <span class="material-icons text-sm text-amber-500">star</span>
                                <span class="text-sm font-semibold text-slate-900">{{ vendor.rating || 0 }}/5</span>
                              </div>
                            </div>
                            <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                              <p class="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Joined</p>
                              <p class="mt-2 text-sm font-semibold text-slate-900">{{ vendor.createdAt ? (vendor.createdAt | date:'short') : 'N/A' }}</p>
                            </div>
                          </div>

                          <div class="px-6 py-4 space-y-3">
                            @switch (businessType) {
                      @case ('hotels') {
                        <!-- Hotels Specific Sections -->
                        <div class="space-y-3">
                          <div class="bg-white rounded border border-gray-200 overflow-hidden">
                            <button
                              (click)="toggleSection(vendor._id, 'staff')"
                              class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition"
                            >
                              <div class="flex items-center gap-2">
                                <span class="material-icons text-blue-600 text-sm">people</span>
                                <span class="text-sm font-semibold text-gray-800">Staff Users</span>
                              </div>
                              <span class="material-icons text-gray-400 text-sm transition-transform"
                                [style.transform]="openSection(vendor._id) === 'staff' ? 'rotate(180deg)' : 'rotate(0deg)'"
                              >expand_more</span>
                            </button>
                            @if (openSection(vendor._id) === 'staff') {
                              <div class="px-4 py-3 bg-gray-50 border-t border-gray-200">
                                <div class="mb-3">
                                  <button
                                    (click)="loadStaff(vendor._id); showAddStaffModal.set(!showAddStaffModal())"
                                    class="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold transition flex items-center gap-1"
                                  >
                                    <span class="material-icons text-sm">add</span>
                                    Add Staff
                                  </button>
                                </div>
                                @if (showAddStaffModal()) {
                                  <div class="mb-3 p-2 bg-white border border-gray-200 rounded text-xs">
                                    <input
                                      type="text"
                                      [(ngModel)]="newStaffName"
                                      placeholder="Name"
                                      class="w-full px-2 py-1 border border-gray-300 rounded mb-1 text-xs"
                                    />
                                    <input
                                      type="email"
                                      [(ngModel)]="newStaffEmail"
                                      placeholder="Email"
                                      class="w-full px-2 py-1 border border-gray-300 rounded mb-1 text-xs"
                                    />
                                    <select
                                      [(ngModel)]="newStaffRole"
                                      class="w-full px-2 py-1 border border-gray-300 rounded mb-2 text-xs"
                                    >
                                      <option value="staff">Staff</option>
                                      <option value="manager">Manager</option>
                                      <option value="receptionist">Receptionist</option>
                                      <option value="housekeeping">Housekeeping</option>
                                    </select>
                                    <button
                                      (click)="addStaff(vendor._id)"
                                      class="px-2 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-semibold"
                                    >
                                      Save
                                    </button>
                                  </div>
                                }
                                @if (staffList().length > 0) {
                                  <div class="text-xs">
                                    @for (staff of staffList(); track staff.id) {
                                      <div class="flex items-center justify-between p-2 border-t border-gray-200">
                                        <div>
                                          <p class="font-semibold text-gray-800">{{ staff.name }}</p>
                                          <p class="text-gray-600">{{ staff.email }} • {{ staff.role }}</p>
                                        </div>
                                        <button
                                          (click)="deleteStaff(staff.id)"
                                          class="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <p class="text-gray-600 text-xs py-2">No staff members added yet</p>
                                }
                              </div>
                            }
                          </div>

                          <div class="bg-white rounded border border-gray-200 overflow-hidden">
                            <button
                              (click)="toggleSection(vendor._id, 'devices')"
                              class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition"
                            >
                              <div class="flex items-center gap-2">
                                <span class="material-icons text-green-600 text-sm">devices</span>
                                <span class="text-sm font-semibold text-gray-800">Smart Devices</span>
                              </div>
                              <span class="material-icons text-gray-400 text-sm transition-transform"
                                [style.transform]="openSection(vendor._id) === 'devices' ? 'rotate(180deg)' : 'rotate(0deg)'"
                              >expand_more</span>
                            </button>
                            @if (openSection(vendor._id) === 'devices') {
                              <div class="px-4 py-3 bg-gray-50 border-t border-gray-200">
                                <div class="mb-3">
                                  <button
                                    (click)="loadDevices(vendor._id)"
                                    [disabled]="devicesLoading()"
                                    class="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold transition disabled:opacity-50"
                                  >
                                    <span class="material-icons text-sm inline-block mr-1" [style.display]="'inline'">refresh</span>
                                    {{ devicesLoading() ? 'Loading...' : 'Load Devices' }}
                                  </button>
                                </div>
                                @if (devicesList().length > 0) {
                                  <div class="text-xs space-y-2">
                                    @for (device of devicesList(); track device._id || device.deviceId) {
                                      <div class="flex items-center justify-between p-2 border border-gray-200 rounded bg-white">
                                        <div>
                                          <p class="font-semibold text-gray-800">{{ device.name || device.deviceId }}</p>
                                          <p class="text-gray-600">{{ device.deviceType || device.type || 'Device' }} •
                                            <span [class]="device.status === true || device.status === 'active' ? 'text-green-600 font-semibold' : 'text-red-600'">
                                              {{ device.status === true ? 'active' : (device.status || 'unknown') }}
                                            </span>
                                          </p>
                                          @if (device.lastActive) {
                                            <p class="text-gray-500 text-xs">Last active: {{ (device.lastActivity || device.lastActive) | date:'short' }}</p>
                                          }
                                        </div>
                                        <button
                                          (click)="deleteDevice(device._id || device.deviceId)"
                                          class="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <p class="text-gray-600 text-xs py-2">No devices found. Click "Load Devices" to fetch from platform.</p>
                                }
                              </div>
                            }
                          </div>

                          <div class="bg-white rounded border border-gray-200 overflow-hidden">
                            <button
                              (click)="toggleSection(vendor._id, 'room-security'); loadHotelSecurity(vendor._id)"
                              class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition"
                            >
                              <div class="flex items-center gap-2">
                                <span class="material-icons text-indigo-600 text-sm">lock</span>
                                <span class="text-sm font-semibold text-gray-800">Room Security & Access</span>
                              </div>
                              <span class="material-icons text-gray-400 text-sm transition-transform"
                                [style.transform]="openSection(vendor._id) === 'room-security' ? 'rotate(180deg)' : 'rotate(0deg)'"
                              >expand_more</span>
                            </button>
                            @if (openSection(vendor._id) === 'room-security') {
                              <div class="px-4 py-3 bg-gray-50 border-t border-gray-200 text-xs space-y-3">
                                @if (hotelSecurityError()) {
                                  <div class="px-3 py-2 rounded border border-red-200 bg-red-50 text-red-700">
                                    {{ hotelSecurityError() }}
                                  </div>
                                }

                                <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                  <div class="bg-white border border-gray-200 rounded p-3">
                                    <p class="text-gray-500">Rooms</p>
                                    <p class="text-lg font-bold text-gray-800">{{ roomsList().length }}</p>
                                  </div>
                                  <div class="bg-white border border-gray-200 rounded p-3">
                                    <p class="text-gray-500">Contactless Ready</p>
                                    <p class="text-lg font-bold text-blue-700">{{ getSecuritySummary('contactlessReadyRooms') }}</p>
                                  </div>
                                  <div class="bg-white border border-gray-200 rounded p-3">
                                    <p class="text-gray-500">Monitored Only</p>
                                    <p class="text-lg font-bold text-amber-700">{{ getSecuritySummary('monitoredOnlyRooms') }}</p>
                                  </div>
                                  <div class="bg-white border border-gray-200 rounded p-3">
                                    <p class="text-gray-500">Unassigned Devices</p>
                                    <p class="text-lg font-bold text-indigo-700">{{ getSecuritySummary('unassignedDevices') }}</p>
                                  </div>
                                </div>

                                @if (hotelSecurityLoading()) {
                                  <div class="py-4 text-gray-600">Loading room security…</div>
                                } @else if (roomsList().length > 0) {
                                  <div class="space-y-2">
                                    @for (room of roomsList(); track room.id) {
                                      <div class="border border-gray-200 rounded bg-white p-3 space-y-3">
                                        <div class="flex items-start justify-between gap-3">
                                          <div>
                                            <p class="font-semibold text-gray-800">Room {{ room.number }}</p>
                                            <p class="text-gray-600">{{ room.type }} • {{ room.capacity }} guests</p>
                                          </div>
                                          <span [class]="'px-2 py-1 rounded text-xs font-semibold ' + getRoomAccessBadgeClass(room)">
                                            {{ getRoomAccessLabel(room) }}
                                          </span>
                                        </div>

                                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                          <div class="border border-blue-100 rounded p-3 bg-blue-50">
                                            <p class="font-semibold text-blue-900 mb-2">Smart Lock</p>
                                            @if (room.smartLockDevice) {
                                              <div class="flex items-center justify-between gap-2">
                                                <div>
                                                  <p class="font-medium text-gray-800">{{ room.smartLockDevice.deviceId }}</p>
                                                  <p class="text-gray-600">Contactless key issuance enabled</p>
                                                </div>
                                                <button
                                                  (click)="unassignSecurityDevice(room.smartLockDevice._id, vendor._id)"
                                                  class="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs"
                                                >
                                                  Remove
                                                </button>
                                              </div>
                                            } @else {
                                              <div class="space-y-2">
                                                <p class="text-gray-600">No smart lock assigned</p>
                                                <select
                                                  [ngModel]="getSelectedSecurityDevice(room.id, 'smart_lock')"
                                                  (ngModelChange)="setSelectedSecurityDevice(room.id, 'smart_lock', $event)"
                                                  class="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                                                >
                                                  <option value="">Select smart lock...</option>
                                                  @for (device of getAvailableSecurityDevices('smart_lock'); track device._id) {
                                                    <option [value]="device._id">{{ device.deviceId }}</option>
                                                  }
                                                </select>
                                                <button
                                                  (click)="assignSecurityDevice(room.id, 'smart_lock', vendor._id)"
                                                  [disabled]="!getSelectedSecurityDevice(room.id, 'smart_lock')"
                                                  class="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded text-xs"
                                                >
                                                  Assign Smart Lock
                                                </button>
                                              </div>
                                            }
                                          </div>

                                          <div class="border border-amber-100 rounded p-3 bg-amber-50">
                                            <p class="font-semibold text-amber-900 mb-2">Door Sensor</p>
                                            @if (room.doorSensorDevice) {
                                              <div class="flex items-center justify-between gap-2">
                                                <div>
                                                  <p class="font-medium text-gray-800">{{ room.doorSensorDevice.deviceId }}</p>
                                                  <p class="text-gray-600">Door monitoring enabled</p>
                                                </div>
                                                <button
                                                  (click)="unassignSecurityDevice(room.doorSensorDevice._id, vendor._id)"
                                                  class="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs"
                                                >
                                                  Remove
                                                </button>
                                              </div>
                                            } @else {
                                              <div class="space-y-2">
                                                <p class="text-gray-600">No door sensor assigned</p>
                                                <select
                                                  [ngModel]="getSelectedSecurityDevice(room.id, 'door_sensor')"
                                                  (ngModelChange)="setSelectedSecurityDevice(room.id, 'door_sensor', $event)"
                                                  class="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                                                >
                                                  <option value="">Select door sensor...</option>
                                                  @for (device of getAvailableSecurityDevices('door_sensor'); track device._id) {
                                                    <option [value]="device._id">{{ device.deviceId }}</option>
                                                  }
                                                </select>
                                                <button
                                                  (click)="assignSecurityDevice(room.id, 'door_sensor', vendor._id)"
                                                  [disabled]="!getSelectedSecurityDevice(room.id, 'door_sensor')"
                                                  class="px-2 py-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded text-xs"
                                                >
                                                  Assign Door Sensor
                                                </button>
                                              </div>
                                            }
                                          </div>
                                        </div>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <p class="text-gray-600 py-2">No room security data available for this hotel.</p>
                                }
                              </div>
                            }
                          </div>

                          <div class="bg-white rounded border border-gray-200 overflow-hidden">
                            <button
                              (click)="toggleSection(vendor._id, 'rooms')"
                              class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition"
                            >
                              <div class="flex items-center gap-2">
                                <span class="material-icons text-purple-600 text-sm">door_front</span>
                                <span class="text-sm font-semibold text-gray-800">Rooms</span>
                              </div>
                              <span class="material-icons text-gray-400 text-sm transition-transform"
                                [style.transform]="openSection(vendor._id) === 'rooms' ? 'rotate(180deg)' : 'rotate(0deg)'"
                              >expand_more</span>
                            </button>
                            @if (openSection(vendor._id) === 'rooms') {
                              <div class="px-4 py-3 bg-gray-50 border-t border-gray-200">
                                <div class="mb-3">
                                  <button
                                    (click)="loadRooms(vendor._id); showAddRoomModal.set(!showAddRoomModal())"
                                    class="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold transition flex items-center gap-1"
                                  >
                                    <span class="material-icons text-sm">add</span>
                                    Add Room
                                  </button>
                                </div>
                                @if (showAddRoomModal()) {
                                  <div class="mb-3 p-2 bg-white border border-gray-200 rounded text-xs">
                                    <input
                                      type="text"
                                      [(ngModel)]="newRoomNumber"
                                      placeholder="Room Number"
                                      class="w-full px-2 py-1 border border-gray-300 rounded mb-1 text-xs"
                                    />
                                    <select
                                      [(ngModel)]="newRoomType"
                                      class="w-full px-2 py-1 border border-gray-300 rounded mb-1 text-xs"
                                    >
                                      <option value="standard">Standard</option>
                                      <option value="deluxe">Deluxe</option>
                                      <option value="suite">Suite</option>
                                    </select>
                                    <input
                                      type="number"
                                      [(ngModel)]="newRoomCapacity"
                                      placeholder="Capacity"
                                      min="1"
                                      max="8"
                                      class="w-full px-2 py-1 border border-gray-300 rounded mb-2 text-xs"
                                    />
                                    <button
                                      (click)="addRoom(vendor._id)"
                                      class="px-2 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-semibold"
                                    >
                                      Save
                                    </button>
                                  </div>
                                }
                                @if (roomsList().length > 0) {
                                  <div class="text-xs">
                                    @for (room of roomsList(); track room.id) {
                                      <div class="flex items-center justify-between p-2 border-t border-gray-200">
                                        <div>
                                          <p class="font-semibold text-gray-800">Room {{ room.number }}</p>
                                          <p class="text-gray-600">{{ room.type }} • {{ room.capacity }} guests • <span [class]="room.status === 'available' ? 'text-green-600 font-semibold' : 'text-orange-600'">{{ room.status }}</span></p>
                                          <p class="text-gray-500 mt-1">Security: {{ getRoomAccessLabel(room) }}</p>
                                        </div>
                                        <button
                                          (click)="deleteRoom(room.id)"
                                          class="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <p class="text-gray-600 text-xs py-2">No rooms added yet</p>
                                }
                              </div>
                            }
                          </div>

                          <div class="bg-white rounded border border-gray-200 overflow-hidden">
                            <button
                              (click)="toggleSection(vendor._id, 'bookings')"
                              class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition"
                            >
                              <div class="flex items-center gap-2">
                                <span class="material-icons text-orange-600 text-sm">event</span>
                                <span class="text-sm font-semibold text-gray-800">Bookings</span>
                              </div>
                              <span class="material-icons text-gray-400 text-sm transition-transform"
                                [style.transform]="openSection(vendor._id) === 'bookings' ? 'rotate(180deg)' : 'rotate(0deg)'"
                              >expand_more</span>
                            </button>
                            @if (openSection(vendor._id) === 'bookings') {
                              <div class="px-4 py-3 bg-gray-50 border-t border-gray-200 text-xs">
                                <button
                                  (click)="loadBookings(vendor._id)"
                                  class="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold mb-3"
                                >
                                  Refresh Bookings
                                </button>
                                @if (bookingsList().length > 0) {
                                  <div class="space-y-2">
                                    @for (booking of bookingsList(); track booking.id) {
                                      <div class="p-2 border border-gray-200 rounded bg-white">
                                        <div class="flex justify-between items-start mb-1">
                                          <p class="font-semibold text-gray-800">{{ booking.guestName }}</p>
                                          <span class="text-xs px-1 rounded bg-green-100 text-green-800 font-semibold">
                                            {{ booking.status }}
                                          </span>
                                        </div>
                                        <p class="text-gray-600 text-xs">Room {{ booking.roomNumber }}</p>
                                        <p class="text-gray-600 text-xs">{{ booking.checkIn }} to {{ booking.checkOut }}</p>
                                        <button (click)="cancelBooking(booking.id)" class="mt-1 px-2 py-0.5 bg-red-600 text-white rounded text-xs">
                                          Cancel
                                        </button>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <p class="text-gray-600 py-2">No bookings</p>
                                }
                              </div>
                            }
                          </div>

                          <div class="bg-white rounded border border-gray-200 overflow-hidden">
                            <button
                              (click)="toggleSection(vendor._id, 'reviews')"
                              class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition"
                            >
                              <div class="flex items-center gap-2">
                                <span class="material-icons text-red-600 text-sm">star_rate</span>
                                <span class="text-sm font-semibold text-gray-800">Reviews & Ratings</span>
                              </div>
                              <span class="material-icons text-gray-400 text-sm transition-transform"
                                [style.transform]="openSection(vendor._id) === 'reviews' ? 'rotate(180deg)' : 'rotate(0deg)'"
                              >expand_more</span>
                            </button>
                            @if (openSection(vendor._id) === 'reviews') {
                              <div class="px-4 py-3 bg-gray-50 border-t border-gray-200 text-xs">
                                <button
                                  (click)="loadReviews(vendor._id)"
                                  class="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold mb-3"
                                >
                                  Load Reviews
                                </button>
                                @if (reviewsList().length > 0) {
                                  <div class="space-y-2">
                                    @for (review of reviewsList(); track review.id) {
                                      <div class="p-2 border border-gray-200 rounded bg-white">
                                        <div class="flex justify-between items-start mb-1">
                                          <p class="font-semibold text-gray-800">{{ review.guestName }}</p>
                                          <div class="flex items-center gap-1">
                                            <span class="text-yellow-500 font-semibold">{{ review.rating }}</span>
                                            <span class="material-icons text-yellow-500 text-sm">star</span>
                                          </div>
                                        </div>
                                        <p class="text-gray-600 text-xs mb-1">{{ review.comment }}</p>
                                        <p class="text-gray-500 text-xs mb-1">{{ review.date }}</p>
                                        <button (click)="deleteReview(review.id)" class="px-2 py-0.5 bg-red-600 text-white rounded text-xs">
                                          Delete
                                        </button>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <p class="text-gray-600 py-2">No reviews</p>
                                }
                              </div>
                            }
                          </div>
                        </div>
                      }
                      @case ('restaurants') {
                        <div class="space-y-4">
                          <div class="rounded-2xl border border-slate-200 bg-white p-2">
                            <div class="flex flex-wrap gap-2">
                              @for (tab of restaurantTabs; track tab.id) {
                                <button
                                  (click)="selectRestaurantTab(vendor._id, tab.id)"
                                  [class]="'rounded-2xl px-4 py-3 text-sm font-bold transition ' + (getRestaurantTab(vendor._id) === tab.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')"
                                >
                                  {{ tab.label }}
                                </button>
                              }
                            </div>
                          </div>

                          <div class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                            @if (getRestaurantTab(vendor._id) === 'menu') {
                              <div class="space-y-4 text-sm">
                                <div class="flex items-center justify-between gap-3">
                                  <div>
                                    <h4 class="text-lg font-black tracking-tight text-slate-900">Menu Items</h4>
                                    <p class="text-sm text-slate-500">Manage the dishes and pricing visible to customers.</p>
                                  </div>
                                  <button (click)="loadMenuItems(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">
                                    Refresh Menu
                                  </button>
                                </div>

                                @if (menuItems().length > 0) {
                                  <div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
                                    @for (item of menuItems(); track item.id) {
                                      <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                        <div class="flex items-start justify-between gap-3">
                                          <div>
                                            <p class="font-bold text-slate-900">{{ item.name }}</p>
                                            <p class="mt-1 text-sm text-slate-500">{{ item.description }}</p>
                                            <p class="mt-3 text-sm font-bold text-orange-600">{{ '$ ' + item.price }}</p>
                                          </div>
                                          <button (click)="deleteMenuItem(item.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">
                                            Delete
                                          </button>
                                        </div>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">
                                    No menu items available.
                                  </div>
                                }
                              </div>
                            }

                            @if (getRestaurantTab(vendor._id) === 'orders') {
                              <div class="space-y-4 text-sm">
                                <div class="flex items-center justify-between gap-3">
                                  <div>
                                    <h4 class="text-lg font-black tracking-tight text-slate-900">Orders</h4>
                                    <p class="text-sm text-slate-500">Track restaurant order flow and recent customer activity.</p>
                                  </div>
                                  <button (click)="loadOrders(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">
                                    Refresh Orders
                                  </button>
                                </div>

                                @if (ordersList().length > 0) {
                                  <div class="overflow-hidden rounded-2xl border border-slate-200">
                                    <table class="min-w-full divide-y divide-slate-200">
                                      <thead class="bg-slate-50">
                                        <tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                                          <th class="px-4 py-3">Order</th>
                                          <th class="px-4 py-3">Customer</th>
                                          <th class="px-4 py-3">Total</th>
                                        </tr>
                                      </thead>
                                      <tbody class="divide-y divide-slate-100 bg-white">
                                        @for (order of ordersList(); track order.id) {
                                          <tr>
                                            <td class="px-4 py-3 text-sm font-semibold text-slate-900">#{{ order.id }}</td>
                                            <td class="px-4 py-3 text-sm text-slate-600">{{ order.customerName }}</td>
                                            <td class="px-4 py-3 text-sm font-bold text-orange-600">{{ '$ ' + order.total }}</td>
                                          </tr>
                                        }
                                      </tbody>
                                    </table>
                                  </div>
                                } @else {
                                  <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">
                                    No orders available.
                                  </div>
                                }
                              </div>
                            }

                            @if (getRestaurantTab(vendor._id) === 'staff') {
                              <div class="space-y-4 text-sm">
                                <div class="flex items-center justify-between gap-3">
                                  <div>
                                    <h4 class="text-lg font-black tracking-tight text-slate-900">Staff</h4>
                                    <p class="text-sm text-slate-500">Review restaurant team members and their assigned roles.</p>
                                  </div>
                                  <button (click)="loadStaff(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">
                                    Refresh Staff
                                  </button>
                                </div>

                                @if (staffList().length > 0) {
                                  <div class="overflow-hidden rounded-2xl border border-slate-200">
                                    <table class="min-w-full divide-y divide-slate-200">
                                      <thead class="bg-slate-50">
                                        <tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                                          <th class="px-4 py-3">Name</th>
                                          <th class="px-4 py-3">Role</th>
                                          <th class="px-4 py-3 text-right">Action</th>
                                        </tr>
                                      </thead>
                                      <tbody class="divide-y divide-slate-100 bg-white">
                                        @for (staff of staffList(); track staff.id) {
                                          <tr>
                                            <td class="px-4 py-3 text-sm font-semibold text-slate-900">{{ staff.name }}</td>
                                            <td class="px-4 py-3 text-sm text-slate-600">{{ staff.role }}</td>
                                            <td class="px-4 py-3 text-right">
                                              <button (click)="deleteStaff(staff.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">
                                                Delete
                                              </button>
                                            </td>
                                          </tr>
                                        }
                                      </tbody>
                                    </table>
                                  </div>
                                } @else {
                                  <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">
                                    No staff records available.
                                  </div>
                                }
                              </div>
                            }

                            @if (getRestaurantTab(vendor._id) === 'reviews') {
                              <div class="space-y-4 text-sm">
                                <div class="flex items-center justify-between gap-3">
                                  <div>
                                    <h4 class="text-lg font-black tracking-tight text-slate-900">Reviews</h4>
                                    <p class="text-sm text-slate-500">Inspect public feedback and moderate problematic reviews.</p>
                                  </div>
                                  <button (click)="loadReviews(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">
                                    Refresh Reviews
                                  </button>
                                </div>

                                @if (reviewsList().length > 0) {
                                  <div class="space-y-3">
                                    @for (review of reviewsList(); track review.id) {
                                      <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                        <div class="flex items-start justify-between gap-3">
                                          <div>
                                            <div class="flex items-center gap-2">
                                              <p class="font-bold text-slate-900">{{ review.guestName }}</p>
                                              <span class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                                                <span class="material-icons !h-4 !w-4 text-sm">star</span>
                                                {{ review.rating }}
                                              </span>
                                            </div>
                                            <p class="mt-2 text-sm text-slate-600">{{ review.comment }}</p>
                                            <p class="mt-2 text-xs text-slate-400">{{ review.date }}</p>
                                          </div>
                                          <button (click)="deleteReview(review.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">
                                            Delete
                                          </button>
                                        </div>
                                      </div>
                                    }
                                  </div>
                                } @else {
                                  <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">
                                    No reviews available.
                                  </div>
                                }
                              </div>
                            }
                          </div>
                        </div>
                      }
                      @case ('retail') {
                        <div class="space-y-4">
                          <div class="rounded-2xl border border-slate-200 bg-white p-2">
                            <div class="flex flex-wrap gap-2">
                              @for (tab of retailTabs; track tab.id) {
                                <button
                                  (click)="selectBusinessTab(vendor._id, tab.id)"
                                  [class]="'rounded-2xl px-4 py-3 text-sm font-bold transition ' + (getBusinessTab(vendor._id, 'inventory') === tab.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')"
                                >
                                  {{ tab.label }}
                                </button>
                              }
                            </div>
                          </div>
                          <div class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                            @if (getBusinessTab(vendor._id, 'inventory') === 'inventory') {
                              <div class="space-y-4">
                                <div class="flex items-center justify-between gap-3">
                                  <div><h4 class="text-lg font-black tracking-tight text-slate-900">Products</h4><p class="text-sm text-slate-500">Inventory available in this retail workspace.</p></div>
                                  <button (click)="loadProducts(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Products</button>
                                </div>
                                @if (productList().length > 0) {
                                  <div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
                                    @for (product of productList(); track product.id) {
                                      <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                        <div class="flex items-start justify-between gap-3">
                                          <div><p class="font-bold text-slate-900">{{ product.name }}</p><p class="mt-1 text-sm text-slate-500">Stock: {{ product.stock }}</p><p class="mt-3 text-sm font-bold text-red-600">{{ '$ ' + product.price }}</p></div>
                                          <button (click)="deleteProduct(product.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button>
                                        </div>
                                      </div>
                                    }
                                  </div>
                                } @else { <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No products available.</div> }
                              </div>
                            }
                            @if (getBusinessTab(vendor._id, 'inventory') === 'sales') {
                              <div class="space-y-4">
                                <div class="flex items-center justify-between gap-3">
                                  <div><h4 class="text-lg font-black tracking-tight text-slate-900">Sales</h4><p class="text-sm text-slate-500">Recent checkout and revenue activity.</p></div>
                                  <button (click)="loadSales(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Sales</button>
                                </div>
                                @if (salesList().length > 0) {
                                  <div class="overflow-hidden rounded-2xl border border-slate-200"><table class="min-w-full divide-y divide-slate-200"><thead class="bg-slate-50"><tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500"><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Date</th></tr></thead><tbody class="divide-y divide-slate-100 bg-white">@for (sale of salesList(); track sale.id) {<tr><td class="px-4 py-3 text-sm font-semibold text-slate-900">{{ sale.customer }}</td><td class="px-4 py-3 text-sm font-bold text-emerald-600">{{ '$ ' + sale.amount }}</td><td class="px-4 py-3 text-sm text-slate-600">{{ sale.date }}</td></tr>}</tbody></table></div>
                                } @else { <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No sales available.</div> }
                              </div>
                            }
                            @if (getBusinessTab(vendor._id, 'inventory') === 'staff') {
                              <div class="space-y-4">
                                <div class="flex items-center justify-between gap-3">
                                  <div><h4 class="text-lg font-black tracking-tight text-slate-900">Staff</h4><p class="text-sm text-slate-500">Store operators and support team members.</p></div>
                                  <button (click)="loadStaff(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Staff</button>
                                </div>
                                @if (staffList().length > 0) {
                                  <div class="overflow-hidden rounded-2xl border border-slate-200"><table class="min-w-full divide-y divide-slate-200"><thead class="bg-slate-50"><tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500"><th class="px-4 py-3">Name</th><th class="px-4 py-3 text-right">Action</th></tr></thead><tbody class="divide-y divide-slate-100 bg-white">@for (staff of staffList(); track staff.id) {<tr><td class="px-4 py-3 text-sm font-semibold text-slate-900">{{ staff.name }}</td><td class="px-4 py-3 text-right"><button (click)="deleteStaff(staff.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></td></tr>}</tbody></table></div>
                                } @else { <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No staff records available.</div> }
                              </div>
                            }
                            @if (getBusinessTab(vendor._id, 'inventory') === 'reviews') {
                              <div class="space-y-4">
                                <div class="flex items-center justify-between gap-3">
                                  <div><h4 class="text-lg font-black tracking-tight text-slate-900">Reviews</h4><p class="text-sm text-slate-500">Public customer sentiment for this store.</p></div>
                                  <button (click)="loadReviews(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Reviews</button>
                                </div>
                                @if (reviewsList().length > 0) {
                                  <div class="space-y-3">@for (review of reviewsList(); track review.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ review.guestName }}</p><p class="mt-2 text-sm text-slate-600">{{ review.comment }}</p></div><button (click)="deleteReview(review.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>
                                } @else { <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No reviews available.</div> }
                              </div>
                            }
                          </div>
                        </div>
                      }
                      @case ('services') {
                        <div class="space-y-4">
                          <div class="rounded-2xl border border-slate-200 bg-white p-2"><div class="flex flex-wrap gap-2">@for (tab of servicesTabs; track tab.id) {<button (click)="selectBusinessTab(vendor._id, tab.id)" [class]="'rounded-2xl px-4 py-3 text-sm font-bold transition ' + (getBusinessTab(vendor._id, 'services') === tab.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')">{{ tab.label }}</button>}</div></div>
                          <div class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                            @if (getBusinessTab(vendor._id, 'services') === 'services') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Services</h4><p class="text-sm text-slate-500">Available services and current pricing.</p></div><button (click)="loadServices(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Services</button></div>@if (serviceList().length > 0) {<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">@for (service of serviceList(); track service.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ service.name }}</p><p class="mt-1 text-sm text-slate-500">{{ service.duration }} min</p><p class="mt-3 text-sm font-bold text-green-600">{{ '$ ' + service.price }}</p></div><button (click)="deleteService(service.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No services available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'services') === 'appointments') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Appointments</h4><p class="text-sm text-slate-500">Upcoming client bookings and time slots.</p></div><button (click)="loadAppointments(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Appointments</button></div>@if (appointmentList().length > 0) {<div class="space-y-3">@for (apt of appointmentList(); track apt.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><p class="font-bold text-slate-900">{{ apt.clientName }}</p><p class="mt-1 text-sm text-slate-600">{{ apt.service }} at {{ apt.time }}</p><p class="mt-1 text-xs text-slate-400">{{ apt.date }}</p></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No appointments available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'services') === 'staff') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Staff</h4><p class="text-sm text-slate-500">Specialists and support staff for this provider.</p></div><button (click)="loadStaff(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Staff</button></div>@if (staffList().length > 0) {<div class="overflow-hidden rounded-2xl border border-slate-200"><table class="min-w-full divide-y divide-slate-200"><thead class="bg-slate-50"><tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500"><th class="px-4 py-3">Name</th><th class="px-4 py-3">Role</th><th class="px-4 py-3 text-right">Action</th></tr></thead><tbody class="divide-y divide-slate-100 bg-white">@for (staff of staffList(); track staff.id) {<tr><td class="px-4 py-3 text-sm font-semibold text-slate-900">{{ staff.name }}</td><td class="px-4 py-3 text-sm text-slate-600">Specialist</td><td class="px-4 py-3 text-right"><button (click)="deleteStaff(staff.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></td></tr>}</tbody></table></div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No staff records available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'services') === 'reviews') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Reviews</h4><p class="text-sm text-slate-500">Customer feedback and moderation view.</p></div><button (click)="loadReviews(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Reviews</button></div>@if (reviewsList().length > 0) {<div class="space-y-3">@for (review of reviewsList(); track review.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ review.guestName }}</p><p class="mt-2 text-sm text-slate-600">{{ review.comment }}</p></div><button (click)="deleteReview(review.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No reviews available.</div>}</div>
                            }
                          </div>
                        </div>
                      }
                      @case ('tours') {
                        <div class="space-y-4">
                          <div class="rounded-2xl border border-slate-200 bg-white p-2"><div class="flex flex-wrap gap-2">@for (tab of toursTabs; track tab.id) {<button (click)="selectBusinessTab(vendor._id, tab.id)" [class]="'rounded-2xl px-4 py-3 text-sm font-bold transition ' + (getBusinessTab(vendor._id, 'tours') === tab.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')">{{ tab.label }}</button>}</div></div>
                          <div class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                            @if (getBusinessTab(vendor._id, 'tours') === 'tours') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Tour Packages</h4><p class="text-sm text-slate-500">Published tour offers and pricing.</p></div><button (click)="loadTourPackages(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Packages</button></div>@if (tourPackageList().length > 0) {<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">@for (tour of tourPackageList(); track tour.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ tour.name }}</p><p class="mt-1 text-sm text-slate-500">{{ tour.duration }} days</p><p class="mt-3 text-sm font-bold text-teal-600">{{ '$ ' + tour.price }}</p></div><button (click)="deleteTourPackage(tour.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No tour packages available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'tours') === 'bookings') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Bookings</h4><p class="text-sm text-slate-500">Recent bookings for this operator.</p></div><button (click)="loadBookings(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Bookings</button></div>@if (bookingsList().length > 0) {<div class="space-y-3">@for (booking of bookingsList(); track booking.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><p class="font-bold text-slate-900">{{ booking.guestName }}</p><p class="mt-1 text-sm text-slate-500">{{ booking.tourName }}</p><p class="mt-2 text-sm font-bold text-teal-600">{{ '$ ' + booking.amount }}</p></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No bookings available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'tours') === 'staff') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Tour Guides</h4><p class="text-sm text-slate-500">Guides and support staff assigned to tours.</p></div><button (click)="loadStaff(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Guides</button></div>@if (staffList().length > 0) {<div class="overflow-hidden rounded-2xl border border-slate-200"><table class="min-w-full divide-y divide-slate-200"><thead class="bg-slate-50"><tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500"><th class="px-4 py-3">Name</th><th class="px-4 py-3">Role</th><th class="px-4 py-3 text-right">Action</th></tr></thead><tbody class="divide-y divide-slate-100 bg-white">@for (staff of staffList(); track staff.id) {<tr><td class="px-4 py-3 text-sm font-semibold text-slate-900">{{ staff.name }}</td><td class="px-4 py-3 text-sm text-slate-600">Guide</td><td class="px-4 py-3 text-right"><button (click)="deleteStaff(staff.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></td></tr>}</tbody></table></div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No guides available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'tours') === 'reviews') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Reviews</h4><p class="text-sm text-slate-500">Guest feedback for tours and guides.</p></div><button (click)="loadReviews(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Reviews</button></div>@if (reviewsList().length > 0) {<div class="space-y-3">@for (review of reviewsList(); track review.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ review.guestName }}</p><p class="mt-2 text-sm text-slate-600">{{ review.comment }}</p></div><button (click)="deleteReview(review.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No reviews available.</div>}</div>
                            }
                          </div>
                        </div>
                      }
                      @case ('delivery') {
                        <div class="space-y-4">
                          <div class="rounded-2xl border border-slate-200 bg-white p-2"><div class="flex flex-wrap gap-2">@for (tab of deliveryTabs; track tab.id) {<button (click)="selectBusinessTab(vendor._id, tab.id)" [class]="'rounded-2xl px-4 py-3 text-sm font-bold transition ' + (getBusinessTab(vendor._id, 'drivers') === tab.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')">{{ tab.label }}</button>}</div></div>
                          <div class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                            @if (getBusinessTab(vendor._id, 'drivers') === 'drivers') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Drivers</h4><p class="text-sm text-slate-500">Active delivery workforce and ratings.</p></div><button (click)="loadDrivers(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Drivers</button></div>@if (driversList().length > 0) {<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">@for (driver of driversList(); track driver.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ driver.name }}</p><p class="mt-1 text-sm text-slate-500">{{ driver.phone }}</p><p class="mt-2 text-xs font-bold text-amber-600">Rating: {{ driver.rating }}/5</p></div><button (click)="deleteDriver(driver.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No drivers available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'drivers') === 'deliveries') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Deliveries</h4><p class="text-sm text-slate-500">Current fulfillment workload and status.</p></div><button (click)="loadDeliveries(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Deliveries</button></div>@if (deliveriesList().length > 0) {<div class="space-y-3">@for (delivery of deliveriesList(); track delivery.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ delivery.customer }}</p><p class="mt-1 text-sm text-slate-500">{{ delivery.destination }}</p><p class="mt-1 text-xs text-slate-400">{{ delivery.time }}</p></div><div class="text-right"><span class="inline-flex rounded-full px-2.5 py-1 text-xs font-bold" [class]="delivery.status === 'delivered' ? 'bg-green-100 text-green-800' : delivery.status === 'in-transit' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'">{{ delivery.status }}</span>@if (delivery.status !== 'delivered' && delivery.status !== 'cancelled') {<button (click)="cancelDelivery(delivery.id)" class="mt-3 block rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Cancel</button>}</div></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No deliveries available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'drivers') === 'vehicles') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Fleet</h4><p class="text-sm text-slate-500">Vehicles assigned to delivery operations.</p></div><button (click)="loadVehicles(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Fleet</button></div>@if (vehiclesList().length > 0) {<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">@for (vehicle of vehiclesList(); track vehicle.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ vehicle.plateNumber }}</p><p class="mt-1 text-sm text-slate-500">{{ vehicle.type }} • {{ vehicle.status }}</p><p class="mt-1 text-xs text-slate-400">Last service: {{ vehicle.lastService }}</p></div><button (click)="deleteVehicle(vehicle.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No vehicles available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'drivers') === 'zones') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Delivery Zones</h4><p class="text-sm text-slate-500">Coverage areas and fulfillment density.</p></div><button (click)="loadDeliveryZones(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Zones</button></div>@if (deliveryZonesList().length > 0) {<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">@for (zone of deliveryZonesList(); track zone.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><p class="font-bold text-slate-900">{{ zone.name }}</p><p class="mt-1 text-sm text-slate-500">Area: {{ zone.area }}</p><p class="mt-1 text-sm text-slate-500">Coverage: {{ zone.coverage }}</p><p class="mt-3 text-sm font-bold text-blue-600">{{ zone.deliveries }} deliveries today</p></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No delivery zones available.</div>}</div>
                            }
                            @if (getBusinessTab(vendor._id, 'drivers') === 'reviews') {
                              <div class="space-y-4"><div class="flex items-center justify-between gap-3"><div><h4 class="text-lg font-black tracking-tight text-slate-900">Reviews</h4><p class="text-sm text-slate-500">Marketplace feedback for this delivery partner.</p></div><button (click)="loadReviews(vendor._id)" class="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600">Refresh Reviews</button></div>@if (reviewsList().length > 0) {<div class="space-y-3">@for (review of reviewsList(); track review.id) {<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-900">{{ review.guestName }}</p><p class="mt-2 text-sm text-slate-600">{{ review.comment }}</p></div><button (click)="deleteReview(review.id)" class="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Delete</button></div></div>}</div>} @else {<div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-slate-500">No reviews available.</div>}</div>
                            }
                          </div>
                        </div>
                      }
                      @default {
                        <!-- Generic Sections for other categories -->
                        <div class="bg-white rounded border border-gray-200 px-4 py-3">
                          <p class="text-sm font-semibold text-gray-800 flex items-center gap-2">
                            <span class="material-icons text-sm">info</span>
                            Category-specific details coming soon...
                          </p>
                        </div>
                      }
                    }
                  </div>

                  <!-- Action Buttons -->
                  <div class="px-6 py-4 border-t border-gray-200 bg-white flex gap-2">
                    <button
                      (click)="editVendor(vendor._id)"
                      class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold transition flex items-center gap-1"
                    >
                      <span class="material-icons text-sm">edit</span>
                      <span class="hidden sm:inline">Edit</span>
                    </button>
                    <button
                      (click)="deleteVendor(vendor._id)"
                      class="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold transition flex items-center gap-1"
                    >
                      <span class="material-icons text-sm">delete</span>
                      <span class="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                        </div>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>
  `,
  styles: [`
    .material-icons {
      font-size: 24px;
      height: 24px;
      width: 24px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  `]
})
export class BusinessVendorListComponent implements OnInit {
  @Input() businessType: 'hotels' | 'restaurants' | 'retail' | 'services' | 'tours' | 'delivery' = 'hotels';
  readonly restaurantTabs: Array<{ id: 'menu' | 'orders' | 'staff' | 'reviews'; label: string }> = [
    { id: 'menu', label: 'Menu' },
    { id: 'orders', label: 'Orders' },
    { id: 'staff', label: 'Staff' },
    { id: 'reviews', label: 'Reviews' }
  ];
  readonly retailTabs: Array<{ id: 'inventory' | 'sales' | 'staff' | 'reviews'; label: string }> = [
    { id: 'inventory', label: 'Products' },
    { id: 'sales', label: 'Sales' },
    { id: 'staff', label: 'Staff' },
    { id: 'reviews', label: 'Reviews' }
  ];
  readonly servicesTabs: Array<{ id: 'services' | 'appointments' | 'staff' | 'reviews'; label: string }> = [
    { id: 'services', label: 'Services' },
    { id: 'appointments', label: 'Appointments' },
    { id: 'staff', label: 'Staff' },
    { id: 'reviews', label: 'Reviews' }
  ];
  readonly toursTabs: Array<{ id: 'tours' | 'bookings' | 'staff' | 'reviews'; label: string }> = [
    { id: 'tours', label: 'Packages' },
    { id: 'bookings', label: 'Bookings' },
    { id: 'staff', label: 'Guides' },
    { id: 'reviews', label: 'Reviews' }
  ];
  readonly deliveryTabs: Array<{ id: 'drivers' | 'deliveries' | 'vehicles' | 'zones' | 'reviews'; label: string }> = [
    { id: 'drivers', label: 'Drivers' },
    { id: 'deliveries', label: 'Deliveries' },
    { id: 'vehicles', label: 'Fleet' },
    { id: 'zones', label: 'Zones' },
    { id: 'reviews', label: 'Reviews' }
  ];

  vendors = signal<any[]>([]);
  filteredVendors = signal<any[]>([]);
  expandedVendor = signal<string | null>(null);

  searchQuery = '';
  selectedStatus = '';

  // Track open sections per vendor
  private openSections = signal<Record<string, string>>({});
  private restaurantTabState = signal<Record<string, 'menu' | 'orders' | 'staff' | 'reviews'>>({});
  private businessTabState = signal<Record<string, string>>({});

  // Staff management
  staffList = signal<any[]>([]);
  showAddStaffModal = signal(false);
  newStaffName = '';
  newStaffEmail = '';
  newStaffRole = 'staff';

  // Devices management
  devicesList = signal<any[]>([]);
  devicesLoading = signal(false);
  hotelSecurityLoading = signal(false);
  hotelSecurityError = signal('');
  currentHotelId = signal<string | null>(null);
  deviceAssignmentsData = signal<any | null>(null);
  securityDeviceSelections: Record<string, string> = {};

  // Rooms management
  roomsList = signal<any[]>([]);
  showAddRoomModal = signal(false);
  newRoomNumber = '';
  newRoomType = 'standard';
  newRoomCapacity = 2;

  // Bookings management
  bookingsList = signal<any[]>([]);

  // Reviews management
  reviewsList = signal<any[]>([]);

  // Restaurants specific
  menuItems = signal<any[]>([]);
  ordersList = signal<any[]>([]);

  // Retail specific
  productList = signal<any[]>([]);
  salesList = signal<any[]>([]);

  // Services specific
  serviceList = signal<any[]>([]);
  appointmentList = signal<any[]>([]);

  // Tours specific
  tourPackageList = signal<any[]>([]);

  // Delivery specific
  driversList = signal<any[]>([]);
  deliveriesList = signal<any[]>([]);
  vehiclesList = signal<any[]>([]);
  deliveryZonesList = signal<any[]>([]);

  constructor(
    private adminService: AdminService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log(`🔄 Loading ${this.businessType} vendors...`);
    this.loadVendors();
  }

  loadVendors(): void {
    // Map plural form to singular for backend
    const vendorTypeMap: Record<string, string> = {
      'hotels': 'hotel',
      'restaurants': 'restaurant',
      'retail': 'retail',
      'services': 'service',
      'tours': 'tour-operator',
      'delivery': 'delivery'
    };

    const vendorType = vendorTypeMap[this.businessType] || this.businessType;
    console.log(`🔍 Querying vendors with type: ${vendorType}`);

    // Call backend with vendorType filter
    const filters = { vendorType };

    this.adminService.getVendors(1, 100, filters).subscribe({
      next: (response: any) => {
        console.log('✅ Vendors API Response:', response);

        // Handle backend response format: { status: 'success', data: [...], pagination: {...} }
        let vendorList = [];

        if (response.data && Array.isArray(response.data)) {
          vendorList = response.data;
        } else if (Array.isArray(response)) {
          vendorList = response;
        }

        console.log(`📊 Found ${vendorList.length} ${this.businessType} vendors:`, vendorList);

        this.vendors.set(vendorList);
        this.filteredVendors.set(vendorList);
      },
      error: (error: any) => {
        console.error('❌ Error loading vendors:', error);
        console.error('Error details:', error.error || error.message);
        this.vendors.set([]);
        this.filteredVendors.set([]);
      }
    });
  }

  filterVendors(): void {
    let filtered = [...this.vendors()];

    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter((v: any) =>
        v.name?.toLowerCase().includes(query) ||
        v.email?.toLowerCase().includes(query)
      );
    }

    if (this.selectedStatus) {
      filtered = filtered.filter((v: any) => v.status === this.selectedStatus);
    }

    this.filteredVendors.set(filtered);
  }

  toggleVendorDetails(vendorId: string): void {
    const nextVendorId = this.expandedVendor() === vendorId ? null : vendorId;
    this.expandedVendor.set(nextVendorId);

    if (nextVendorId && this.businessType === 'restaurants') {
      const nextTab = this.getRestaurantTab(vendorId);
      this.loadRestaurantTabData(vendorId, nextTab);
    } else if (nextVendorId && ['retail', 'services', 'tours', 'delivery'].includes(this.businessType)) {
      const nextTab = this.getBusinessTab(vendorId, this.getDefaultBusinessTab());
      this.loadBusinessTabData(vendorId, nextTab);
    }
  }

  toggleSection(vendorId: string, section: string): void {
    const sections = { ...this.openSections() };
    if (sections[vendorId] === section) {
      delete sections[vendorId];
    } else {
      sections[vendorId] = section;
    }
    this.openSections.set(sections);
  }

  openSection(vendorId: string): string | undefined {
    return this.openSections()[vendorId];
  }

  getRestaurantTab(vendorId: string): 'menu' | 'orders' | 'staff' | 'reviews' {
    return this.restaurantTabState()[vendorId] || 'menu';
  }

  selectRestaurantTab(vendorId: string, tab: 'menu' | 'orders' | 'staff' | 'reviews'): void {
    this.restaurantTabState.set({
      ...this.restaurantTabState(),
      [vendorId]: tab
    });
    this.loadRestaurantTabData(vendorId, tab);
  }

  private loadRestaurantTabData(vendorId: string, tab: 'menu' | 'orders' | 'staff' | 'reviews'): void {
    switch (tab) {
      case 'menu':
        this.loadMenuItems(vendorId);
        break;
      case 'orders':
        this.loadOrders(vendorId);
        break;
      case 'staff':
        this.loadStaff(vendorId);
        break;
      case 'reviews':
        this.loadReviews(vendorId);
        break;
    }
  }

  getBusinessTab(vendorId: string, fallback: string): string {
    return this.businessTabState()[vendorId] || fallback;
  }

  selectBusinessTab(vendorId: string, tab: string): void {
    this.businessTabState.set({
      ...this.businessTabState(),
      [vendorId]: tab
    });
    this.loadBusinessTabData(vendorId, tab);
  }

  private getDefaultBusinessTab(): string {
    const defaults: Record<string, string> = {
      retail: 'inventory',
      services: 'services',
      tours: 'tours',
      delivery: 'drivers'
    };
    return defaults[this.businessType] || 'overview';
  }

  private loadBusinessTabData(vendorId: string, tab: string): void {
    switch (tab) {
      case 'inventory':
        this.loadProducts(vendorId);
        break;
      case 'sales':
        this.loadSales(vendorId);
        break;
      case 'services':
        this.loadServices(vendorId);
        break;
      case 'appointments':
        this.loadAppointments(vendorId);
        break;
      case 'tours':
        this.loadTourPackages(vendorId);
        break;
      case 'bookings':
        this.loadBookings(vendorId);
        break;
      case 'drivers':
        this.loadDrivers(vendorId);
        break;
      case 'deliveries':
        this.loadDeliveries(vendorId);
        break;
      case 'vehicles':
        this.loadVehicles(vendorId);
        break;
      case 'zones':
        this.loadDeliveryZones(vendorId);
        break;
      case 'staff':
        this.loadStaff(vendorId);
        break;
      case 'reviews':
        this.loadReviews(vendorId);
        break;
    }
  }

  getCategoryLabel(): string {
    const labels: Record<string, string> = {
      hotels: 'Hotels',
      restaurants: 'Restaurants',
      retail: 'Retail Stores',
      services: 'Services',
      tours: 'Tours & Travel',
      delivery: 'Delivery'
    };
    return labels[this.businessType];
  }

  getCategorySingularLabel(): string {
    const labels: Record<string, string> = {
      hotels: 'Hotel',
      restaurants: 'Restaurant',
      retail: 'Retail Store',
      services: 'Service',
      tours: 'Tour Operator',
      delivery: 'Delivery Partner'
    };
    return labels[this.businessType];
  }

  getCategoryIcon(): string {
    const icons: Record<string, string> = {
      hotels: 'hotel',
      restaurants: 'restaurant',
      retail: 'storefront',
      services: 'build',
      tours: 'flight_takeoff',
      delivery: 'local_shipping'
    };
    return icons[this.businessType];
  }

  getCategoryColor(): string {
    const colors: Record<string, string> = {
      hotels: 'text-blue-600',
      restaurants: 'text-orange-600',
      retail: 'text-red-600',
      services: 'text-green-600',
      tours: 'text-teal-600',
      delivery: 'text-red-700'
    };
    return colors[this.businessType];
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-700',
      verified: 'bg-sky-100 text-sky-700',
      active: 'bg-emerald-100 text-emerald-700',
      suspended: 'bg-rose-100 text-rose-700',
      blocked: 'bg-red-100 text-red-700'
    };
    return classes[status] || 'bg-gray-100 text-gray-800';
  }

  getKycBadgeClass(kycStatus: string): string {
    const classes: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    };
    return classes[kycStatus] || 'bg-gray-100 text-gray-800';
  }

  getStatusCount(status: string): number {
    return this.vendors().filter((vendor) => vendor.status === status).length;
  }

  editVendor(vendorId: string): void {
    this.router.navigate(['/vendor-detail', vendorId]);
  }

  deleteVendor(vendorId: string): void {
    if (confirm('Are you sure you want to delete this vendor?')) {
      this.adminService.deleteVendor(vendorId).subscribe({
        next: () => {
          this.loadVendors();
          console.log('Vendor deleted successfully');
        },
        error: (error: any) => console.error('Error deleting vendor:', error)
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/admin-dashboard']);
  }

  // ============================================
  // STAFF MANAGEMENT
  // ============================================

  loadStaff(vendorId: string): void {
    // For now, generate mock staff data
    // In production, this would call: this.adminService.getVendorStaff(vendorId)
    const mockStaff = [
      { id: '1', name: 'John Manager', email: 'john@hotel.com', role: 'manager' },
      { id: '2', name: 'Jane Receptionist', email: 'jane@hotel.com', role: 'receptionist' },
      { id: '3', name: 'Bob Housekeeper', email: 'bob@hotel.com', role: 'housekeeping' }
    ];
    this.staffList.set(mockStaff);
  }

  addStaff(vendorId: string): void {
    if (!this.newStaffName || !this.newStaffEmail) {
      alert('Please fill all fields');
      return;
    }

    const newStaff = {
      id: Date.now().toString(),
      name: this.newStaffName,
      email: this.newStaffEmail,
      role: this.newStaffRole,
      vendorId
    };

    this.staffList.set([...this.staffList(), newStaff]);
    this.newStaffName = '';
    this.newStaffEmail = '';
    this.newStaffRole = 'staff';
    this.showAddStaffModal.set(false);
  }

  deleteStaff(staffId: string): void {
    if (confirm('Remove this staff member?')) {
      this.staffList.set(this.staffList().filter(s => s.id !== staffId));
    }
  }

  private resolveHotelByVendor(vendorId: string, onResolved: (hotel: any) => void): void {
    this.hotelSecurityError.set('');
    this.adminService.getHotelByVendorOwner(vendorId).subscribe({
      next: (response: any) => {
        const hotel = response?.data || null;
        if (!hotel?._id) {
          this.hotelSecurityError.set('Hotel profile not found for this vendor.');
          return;
        }

        this.currentHotelId.set(hotel._id);
        onResolved(hotel);
      },
      error: (error: any) => {
        console.error('❌ Error resolving hotel for vendor:', error);
        this.hotelSecurityError.set('Failed to resolve hotel profile.');
      }
    });
  }

  // ============================================
  // DEVICES MANAGEMENT
  // ============================================

  loadDevices(vendorId: string): void {
    this.devicesLoading.set(true);
    this.resolveHotelByVendor(vendorId, (hotel) => {
      this.adminService.getHotelDeviceAssignments(hotel._id).subscribe({
        next: (response: any) => {
          const data = response?.data || {};
          this.deviceAssignmentsData.set(data);
          this.devicesList.set(this.flattenHotelDevices(data));
          console.log('✅ Hotel devices loaded:', data);
          this.devicesLoading.set(false);
        },
        error: (error: any) => {
          console.error('❌ Error loading hotel devices:', error);
          this.devicesLoading.set(false);
          this.hotelSecurityError.set('Failed to load hotel devices.');
        }
      });
    });
  }

  deleteDevice(deviceId: string): void {
    if (confirm('Delete this device?')) {
      this.adminService.deleteDevice(deviceId).subscribe({
        next: () => {
          this.devicesList.set(this.devicesList().filter(d => d._id !== deviceId && d.deviceId !== deviceId));
          console.log('✅ Device deleted');
        },
        error: (error: any) => console.error('❌ Error deleting device:', error)
      });
    }
  }

  // ============================================
  // ROOMS MANAGEMENT
  // ============================================

  loadRooms(vendorId: string): void {
    this.resolveHotelByVendor(vendorId, (hotel) => {
      this.adminService.getHotelRooms(hotel._id).subscribe({
        next: (response: any) => {
          const rooms = Array.isArray(response?.data) ? response.data : [];
          this.roomsList.set(
            rooms.map((room: any) => ({
              id: room._id,
              number: room.roomNumber,
              type: room.roomType,
              capacity: room.capacity,
              status: room.status,
              accessMode: room.accessMode || 'none',
              contactlessReady: room.contactlessReady === true,
              monitoringEnabled: room.monitoringEnabled === true,
              smartLockDevice: room.smartLockDevice || null,
              doorSensorDevice: room.doorSensorDevice || null
            }))
          );
        },
        error: (error: any) => {
          console.error('❌ Error loading hotel rooms:', error);
          this.hotelSecurityError.set('Failed to load rooms.');
        }
      });
    });
  }

  addRoom(vendorId: string): void {
    if (!this.newRoomNumber) {
      alert('Please enter room number');
      return;
    }

    const newRoom = {
      id: Date.now().toString(),
      number: this.newRoomNumber,
      type: this.newRoomType,
      capacity: this.newRoomCapacity,
      status: 'available',
      vendorId
    };

    this.roomsList.set([...this.roomsList(), newRoom]);
    this.newRoomNumber = '';
    this.newRoomType = 'standard';
    this.newRoomCapacity = 2;
    this.showAddRoomModal.set(false);
  }

  deleteRoom(roomId: string): void {
    if (confirm('Delete this room?')) {
      this.roomsList.set(this.roomsList().filter(r => r.id !== roomId));
    }
  }

  loadHotelSecurity(vendorId: string): void {
    this.hotelSecurityLoading.set(true);
    this.resolveHotelByVendor(vendorId, (hotel) => {
      this.adminService.getHotelDeviceAssignments(hotel._id).subscribe({
        next: (response: any) => {
          this.deviceAssignmentsData.set(response?.data || null);
          const assignmentMap = response?.data?.assignmentMap || {};
          this.roomsList.set(
            Object.values(assignmentMap).map((entry: any) => ({
              id: entry.room?._id,
              number: entry.room?.roomNumber,
              type: entry.room?.roomType,
              capacity: entry.room?.capacity,
              status: entry.room?.status,
              accessMode: entry.room?.accessMode || 'none',
              contactlessReady: entry.room?.contactlessReady === true,
              monitoringEnabled: entry.room?.monitoringEnabled === true,
              smartLockDevice: entry.room?.smartLockDevice || null,
              doorSensorDevice: entry.room?.doorSensorDevice || null,
              assignedDevices: entry.devices || []
            }))
          );
          this.devicesList.set(this.flattenHotelDevices(response?.data || {}));
          this.hotelSecurityLoading.set(false);
        },
        error: (error: any) => {
          console.error('❌ Error loading room security:', error);
          this.hotelSecurityError.set('Failed to load room security.');
          this.hotelSecurityLoading.set(false);
        }
      });
    });
  }

  flattenHotelDevices(data: any): any[] {
    const assignmentMap = data?.assignmentMap || {};
    const assignedDevices = Object.values(assignmentMap).flatMap((entry: any) => entry?.devices || []);
    const unassignedDevices = Array.isArray(data?.unassignedDevices) ? data.unassignedDevices : [];
    return [...assignedDevices, ...unassignedDevices];
  }

  getSecuritySummary(key: 'contactlessReadyRooms' | 'monitoredOnlyRooms' | 'unassignedDevices' | 'assignedDevices'): number {
    const summary = this.deviceAssignmentsData()?.summary || {};
    return Number(summary[key] || 0);
  }

  getAvailableSecurityDevices(type: 'smart_lock' | 'door_sensor'): any[] {
    const unassignedDevices = this.deviceAssignmentsData()?.unassignedDevices || [];
    return unassignedDevices.filter((device: any) => device.deviceType === type);
  }

  getSelectedSecurityDevice(roomId: string, type: 'smart_lock' | 'door_sensor'): string {
    return this.securityDeviceSelections[`${roomId}:${type}`] || '';
  }

  setSelectedSecurityDevice(roomId: string, type: 'smart_lock' | 'door_sensor', value: string): void {
    this.securityDeviceSelections[`${roomId}:${type}`] = value;
  }

  assignSecurityDevice(roomId: string, type: 'smart_lock' | 'door_sensor', vendorId: string): void {
    const hotelId = this.currentHotelId();
    const deviceId = this.getSelectedSecurityDevice(roomId, type);
    if (!hotelId || !deviceId) {
      return;
    }

    this.hotelSecurityLoading.set(true);
    this.adminService.assignHotelDeviceToRoom(hotelId, deviceId, roomId).subscribe({
      next: () => {
        this.setSelectedSecurityDevice(roomId, type, '');
        this.loadHotelSecurity(vendorId);
      },
      error: (error: any) => {
        console.error('❌ Error assigning security device:', error);
        this.hotelSecurityError.set(`Failed to assign ${type.replace('_', ' ')}.`);
        this.hotelSecurityLoading.set(false);
      }
    });
  }

  unassignSecurityDevice(deviceId: string, vendorId: string): void {
    const hotelId = this.currentHotelId();
    if (!hotelId) {
      return;
    }

    this.hotelSecurityLoading.set(true);
    this.adminService.unassignHotelDeviceFromRoom(hotelId, deviceId).subscribe({
      next: () => {
        this.loadHotelSecurity(vendorId);
      },
      error: (error: any) => {
        console.error('❌ Error unassigning security device:', error);
        this.hotelSecurityError.set('Failed to unassign device.');
        this.hotelSecurityLoading.set(false);
      }
    });
  }

  getRoomAccessBadgeClass(room: any): string {
    const classes: Record<string, string> = {
      hybrid: 'bg-emerald-100 text-emerald-700',
      smart_lock: 'bg-blue-100 text-blue-700',
      door_sensor: 'bg-amber-100 text-amber-700',
      none: 'bg-slate-100 text-slate-700'
    };
    return classes[room?.accessMode || 'none'] || 'bg-slate-100 text-slate-700';
  }

  getRoomAccessLabel(room: any): string {
    const labels: Record<string, string> = {
      hybrid: 'Contactless + Monitoring',
      smart_lock: 'Contactless Ready',
      door_sensor: 'Monitored Only',
      none: 'Manual Access'
    };
    return labels[room?.accessMode || 'none'] || 'Manual Access';
  }

  // ============================================
  // BOOKINGS MANAGEMENT
  // ============================================

  loadBookings(vendorId: string): void {
    // Mock bookings data
    const mockBookings = [
      { id: '1', guestName: 'John Doe', roomNumber: '101', checkIn: '2024-03-15', checkOut: '2024-03-18', status: 'confirmed', amount: 450 },
      { id: '2', guestName: 'Jane Smith', roomNumber: '102', checkIn: '2024-03-16', checkOut: '2024-03-20', status: 'confirmed', amount: 800 },
      { id: '3', guestName: 'Bob Johnson', roomNumber: '103', checkIn: '2024-03-17', checkOut: '2024-03-19', status: 'pending', amount: 600 }
    ];
    this.bookingsList.set(mockBookings);
  }

  cancelBooking(bookingId: string): void {
    if (confirm('Cancel this booking?')) {
      this.bookingsList.set(
        this.bookingsList().map(b =>
          b.id === bookingId ? { ...b, status: 'cancelled' } : b
        )
      );
    }
  }

  // ============================================
  // REVIEWS MANAGEMENT
  // ============================================

  loadReviews(vendorId: string): void {
    // Mock reviews data
    const mockReviews = [
      { id: '1', guestName: 'John Doe', rating: 5, comment: 'Excellent service!', date: '2024-03-10' },
      { id: '2', guestName: 'Jane Smith', rating: 4, comment: 'Good facilities, friendly staff', date: '2024-03-08' },
      { id: '3', guestName: 'Bob Johnson', rating: 3, comment: 'Average experience', date: '2024-03-05' }
    ];
    this.reviewsList.set(mockReviews);
  }

  deleteReview(reviewId: string): void {
    if (confirm('Delete this review?')) {
      this.reviewsList.set(this.reviewsList().filter(r => r.id !== reviewId));
    }
  }

  // ============================================
  // RESTAURANTS MANAGEMENT
  // ============================================

  loadMenuItems(vendorId: string): void {
    const mockMenu = [
      { id: '1', name: 'Pasta Carbonara', description: 'Classic Italian', price: '15.99' },
      { id: '2', name: 'Grilled Salmon', description: 'Fresh Atlantic', price: '24.99' },
      { id: '3', name: 'Margherita Pizza', description: 'Traditional', price: '12.99' }
    ];
    this.menuItems.set(mockMenu);
  }

  deleteMenuItem(itemId: string): void {
    if (confirm('Delete this menu item?')) {
      this.menuItems.set(this.menuItems().filter(m => m.id !== itemId));
    }
  }

  loadOrders(vendorId: string): void {
    const mockOrders = [
      { id: '1001', customerName: 'John Doe', items: 3, total: '45.50', status: 'completed' },
      { id: '1002', customerName: 'Jane Smith', items: 2, total: '38.20', status: 'pending' },
      { id: '1003', customerName: 'Bob Wilson', items: 5, total: '89.99', status: 'completed' }
    ];
    this.ordersList.set(mockOrders);
  }

  // ============================================
  // RETAIL MANAGEMENT
  // ============================================

  loadProducts(vendorId: string): void {
    const mockProducts = [
      { id: '1', name: 'T-Shirt Blue', stock: 45, price: '19.99' },
      { id: '2', name: 'Jeans Classic', stock: 23, price: '59.99' },
      { id: '3', name: 'Sneakers White', stock: 12, price: '89.99' }
    ];
    this.productList.set(mockProducts);
  }

  deleteProduct(productId: string): void {
    if (confirm('Delete this product?')) {
      this.productList.set(this.productList().filter(p => p.id !== productId));
    }
  }

  loadSales(vendorId: string): void {
    const mockSales = [
      { id: '1', customer: 'Alice Johnson', amount: '125.50', date: '2024-03-15' },
      { id: '2', customer: 'Charlie Brown', amount: '89.99', date: '2024-03-14' },
      { id: '3', customer: 'Diana Prince', amount: '250.00', date: '2024-03-13' }
    ];
    this.salesList.set(mockSales);
  }

  // ============================================
  // SERVICES MANAGEMENT
  // ============================================

  loadServices(vendorId: string): void {
    const mockServices = [
      { id: '1', name: 'Haircut', duration: 30, price: '25.00' },
      { id: '2', name: 'Hair Coloring', duration: 120, price: '75.00' },
      { id: '3', name: 'Massage', duration: 60, price: '60.00' }
    ];
    this.serviceList.set(mockServices);
  }

  deleteService(serviceId: string): void {
    if (confirm('Delete this service?')) {
      this.serviceList.set(this.serviceList().filter(s => s.id !== serviceId));
    }
  }

  loadAppointments(vendorId: string): void {
    const mockAppointments = [
      { id: '1', clientName: 'Emma Stone', service: 'Haircut', date: '2024-03-20', time: '10:00' },
      { id: '2', clientName: 'Michael Scott', service: 'Massage', date: '2024-03-20', time: '14:00' },
      { id: '3', clientName: 'Sarah Connor', service: 'Hair Coloring', date: '2024-03-21', time: '09:00' }
    ];
    this.appointmentList.set(mockAppointments);
  }

  // ============================================
  // TOURS MANAGEMENT
  // ============================================

  loadTourPackages(vendorId: string): void {
    const mockTours = [
      { id: '1', name: 'Safari Adventure', duration: 5, groupSize: 8, price: '1200.00' },
      { id: '2', name: 'City Explorer', duration: 3, groupSize: 15, price: '450.00' },
      { id: '3', name: 'Mountain Trek', duration: 7, groupSize: 6, price: '1800.00' }
    ];
    this.tourPackageList.set(mockTours);
  }

  deleteTourPackage(tourId: string): void {
    if (confirm('Delete this tour?')) {
      this.tourPackageList.set(this.tourPackageList().filter(t => t.id !== tourId));
    }
  }

  // ============================================
  // DELIVERY MANAGEMENT
  // ============================================

  loadDrivers(vendorId: string): void {
    const mockDrivers = [
      { id: '1', name: 'Ahmed Hassan', phone: '+234-801-234-5001', status: 'active', rating: '4.8' },
      { id: '2', name: 'Fatima Abubakar', phone: '+234-802-234-5002', status: 'active', rating: '4.6' },
      { id: '3', name: 'Ibrahim Okafor', phone: '+234-803-234-5003', status: 'active', rating: '4.9' }
    ];
    this.driversList.set(mockDrivers);
  }

  deleteDriver(driverId: string): void {
    if (confirm('Remove this driver?')) {
      this.driversList.set(this.driversList().filter(d => d.id !== driverId));
    }
  }

  loadDeliveries(vendorId: string): void {
    const mockDeliveries = [
      { id: '1', customer: 'John Doe', destination: '123 Main St', status: 'delivered', time: '14:30' },
      { id: '2', customer: 'Jane Smith', destination: '456 Oak Ave', status: 'in-transit', time: '15:00' },
      { id: '3', customer: 'Bob Wilson', destination: '789 Pine Rd', status: 'pending', time: '16:00' }
    ];
    this.deliveriesList.set(mockDeliveries);
  }

  cancelDelivery(deliveryId: string): void {
    if (confirm('Cancel this delivery?')) {
      this.deliveriesList.set(
        this.deliveriesList().map(d =>
          d.id === deliveryId ? { ...d, status: 'cancelled' } : d
        )
      );
    }
  }

  loadVehicles(vendorId: string): void {
    const mockVehicles = [
      { id: '1', plateNumber: 'AAB-123-XYZ', type: 'Motorcycle', status: 'active', lastService: '2024-03-01' },
      { id: '2', plateNumber: 'BAC-456-ABC', type: 'Car', status: 'active', lastService: '2024-02-15' },
      { id: '3', plateNumber: 'CAD-789-DEF', type: 'Van', status: 'maintenance', lastService: '2024-01-20' }
    ];
    this.vehiclesList.set(mockVehicles);
  }

  deleteVehicle(vehicleId: string): void {
    if (confirm('Delete this vehicle?')) {
      this.vehiclesList.set(this.vehiclesList().filter(v => v.id !== vehicleId));
    }
  }

  loadDeliveryZones(vendorId: string): void {
    const mockZones = [
      { id: '1', name: 'Downtown', area: '5 sq km', coverage: '100%', deliveries: 45 },
      { id: '2', name: 'Suburbs', area: '12 sq km', coverage: '95%', deliveries: 62 },
      { id: '3', name: 'Industrial', area: '8 sq km', coverage: '88%', deliveries: 28 }
    ];
    this.deliveryZonesList.set(mockZones);
  }
}
