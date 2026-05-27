import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelService, RoomTuyaPasswordRecord, SmartAccessGrantRecord } from '../../../../../services/hotel.service';
import { AuthService } from '../../../../../services/auth.service';
import { ImageUploadService } from '../../../../../services/image-upload.service';
import { forkJoin } from 'rxjs';

interface Device {
  _id: string;
  deviceId: string;
  deviceType: 'motion_sensor' | 'door_sensor' | 'smart_lock' | 'thermostat' | 'camera' | 'light' | 'speaker';
  status: boolean;
  battery?: number;
  tuyaDeviceId?: string;
  room?: string;
  roomNumber?: number;
}

interface Room {
  _id?: string;
  roomNumber: string;
  roomType: 'single' | 'double' | 'suite' | 'deluxe' | 'villa' | 'presidential';
  floor: number;
  capacity: number;
  pricePerNight: number;
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance' | 'reserved';
  displayStatus?: 'available' | 'occupied' | 'cleaning' | 'maintenance' | 'reserved';
  amenities?: string[];
  images?: string[];
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  // Security/Device fields
  accessMode?: 'none' | 'smart_lock' | 'door_sensor' | 'hybrid';
  contactlessReady?: boolean;
  monitoringEnabled?: boolean;
  smartLockDevice?: Device | string | null;
  doorSensorDevice?: Device | string | null;
  assignedDevices?: Device[];
}

interface RoomTask {
  _id?: string;
  room?: { _id?: string; roomNumber?: string; floor?: number; status?: string } | string;
  roomNumber: string;
  booking?: { bookingNumber?: string; checkOutDate?: string; status?: string } | string;
  taskType: 'checkout-cleaning' | 'stayover-cleaning' | 'deep-cleaning' | 'maintenance' | 'inspection' | 'minibar-restock' | 'room-service-delivery' | 'hotel-service-request';
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'assigned' | 'in-progress' | 'completed' | 'cancelled';
  scheduledDate: string;
  dueAt?: string;
  assignedStaff?: { _id?: string; name?: string; position?: string; department?: string } | string;
  completionNotes?: string;
  source?: string;
}

interface StaffOption {
  _id: string;
  name: string;
  position: string;
  department: string;
}

interface DeviceLog {
  time?: string;
  code?: string;
  value?: string;
  event_time?: number;
  timestamp?: string | number;
  duration?: number;
  raw?: any;
}

interface RoomKeyAccessForm {
  staffId: string;
  validFrom: string;
  validUntil: string;
  timeZone: string;
  notes: string;
}

type RoomDeviceReference = Device | string | null | undefined;

@Component({
  selector: 'app-hotel-rooms',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-8 space-y-6">
      <!-- Header -->
      <div class="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-8 text-white shadow-lg">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-3xl font-bold mb-2">Rooms Management</h1>
            <p class="text-blue-100">Manage room inventory with booking-synced availability</p>
          </div>
          <button
            (click)="openAddRoomModal()"
            class="bg-white text-blue-600 font-bold py-2 px-6 rounded-lg hover:bg-blue-50 transition"
          >
            ➕ Add New Room
          </button>
        </div>
      </div>

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="bg-blue-50 border border-blue-300 text-blue-700 px-4 py-3 rounded-lg">
          <p class="font-semibold">Loading rooms...</p>
        </div>
      }

      <!-- Error State -->
      @if (errorMessage()) {
        <div class="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg">
          <p class="font-semibold">{{ errorMessage() }}</p>
        </div>
      }

      <!-- Rooms Statistics -->
      <div class="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-slate-500">
          <p class="text-slate-600 text-sm font-medium">Total Rooms</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ totalRoomsCount() }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-emerald-500">
          <p class="text-slate-600 text-sm font-medium">Available</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('available') }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-blue-500">
          <p class="text-slate-600 text-sm font-medium">Occupied</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('occupied') }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-indigo-500">
          <p class="text-slate-600 text-sm font-medium">Reserved</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('reserved') }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-yellow-500">
          <p class="text-slate-600 text-sm font-medium">Cleaning</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('cleaning') }}</p>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-md border-l-4 border-red-500">
          <p class="text-slate-600 text-sm font-medium">Maintenance</p>
          <p class="text-2xl font-bold text-slate-900 mt-1">{{ countByStatus('maintenance') }}</p>
        </div>
      </div>

      <div class="rounded-2xl bg-white p-2 shadow-md">
        <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
          <button
            (click)="activeTab.set('inventory')"
            class="rounded-xl px-5 py-3 text-left text-sm font-semibold transition"
            [ngClass]="activeTab() === 'inventory' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
          >
            Capacity
          </button>
          <button
            (click)="activeTab.set('operations')"
            class="rounded-xl px-5 py-3 text-left text-sm font-semibold transition"
            [ngClass]="activeTab() === 'operations' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
          >
            Operations Queue
          </button>
        </div>
      </div>

      @if (activeTab() === 'inventory') {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-lg shadow-md">
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (keyup)="filterRooms()"
            placeholder="Search by room number..."
            class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
          <select
            [(ngModel)]="selectedType"
            (change)="filterRooms()"
            class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
          >
            <option value="">All Types</option>
            <option value="single">Single</option>
            <option value="double">Double</option>
            <option value="suite">Suite</option>
            <option value="deluxe">Deluxe</option>
            <option value="presidential">Presidential</option>
            <option value="villa">Villa</option>
          </select>
          <select
            [(ngModel)]="selectedStatus"
            (change)="filterRooms()"
            class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600"
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="reserved">Reserved</option>
            <option value="cleaning">Cleaning</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>

        <div class="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg">
          <p class="text-sm font-medium">
            Room availability shown here is derived from both room records and active bookings.
          </p>
        </div>

        <div class="bg-white rounded-lg shadow-md overflow-hidden">
          <div class="border-b border-slate-200 px-6 py-5">
            <h2 class="text-2xl font-bold text-slate-900">Room Inventory</h2>
            <p class="mt-1 text-sm text-slate-500">Review room status, assigned security devices, and logs.</p>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead class="bg-slate-100 border-b border-slate-200">
                <tr>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Room #</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Type</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Floor</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Capacity</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Price/Night</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Status</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Security</th>
                  <th class="px-6 py-4 text-left text-sm font-semibold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                @if (filteredRooms().length === 0) {
                  <tr>
                    <td colspan="8" class="px-6 py-8 text-center text-slate-600">
                      No rooms found
                    </td>
                  </tr>
                } @else {
                  @for (room of paginatedRooms(); track room._id) {
                    <tr class="hover:bg-slate-50 transition">
                      <td class="px-6 py-4 font-medium text-slate-900">{{ room.roomNumber }}</td>
                      <td class="px-6 py-4 text-slate-600">{{ room.roomType | titlecase }}</td>
                      <td class="px-6 py-4 text-slate-600">{{ room.floor }}</td>
                      <td class="px-6 py-4 text-slate-600">{{ room.capacity }}</td>
                      <td class="px-6 py-4 font-medium text-slate-900">
                        <span class="currency-prefix">$</span>{{ room.pricePerNight }}
                      </td>
                      <td class="px-6 py-4">
                        <span
                          [ngClass]="{
                            'bg-emerald-100 text-emerald-700': (room.displayStatus || room.status) === 'available',
                            'bg-blue-100 text-blue-700': (room.displayStatus || room.status) === 'occupied',
                            'bg-indigo-100 text-indigo-700': (room.displayStatus || room.status) === 'reserved',
                            'bg-yellow-100 text-yellow-700': (room.displayStatus || room.status) === 'cleaning',
                            'bg-red-100 text-red-700': (room.displayStatus || room.status) === 'maintenance'
                          }"
                          class="px-3 py-1 rounded-full text-xs font-medium"
                        >
                          {{ (room.displayStatus || room.status) | titlecase }}
                        </span>
                      </td>
                      <td class="px-6 py-4">
                        <div class="flex flex-wrap gap-2">
                          @if (room.accessMode === 'smart_lock' || room.accessMode === 'hybrid') {
                            <span class="flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider"
                              [ngClass]="isDeviceOnline(room.smartLockDevice) ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'"
                              [title]="isDeviceOnline(room.smartLockDevice) ? 'Smart Lock Online' : 'Smart Lock Offline'">
                              <span class="w-1.5 h-1.5 rounded-full" [ngClass]="isDeviceOnline(room.smartLockDevice) ? 'bg-emerald-500' : 'bg-red-500'"></span>
                              Lock
                            </span>
                          }
                          @if (room.accessMode === 'door_sensor' || room.accessMode === 'hybrid') {
                            <span class="flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider"
                              [ngClass]="isDeviceOnline(room.doorSensorDevice) ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-red-50 text-red-700 border border-red-200'"
                              [title]="isDeviceOnline(room.doorSensorDevice) ? 'Door Sensor Online' : 'Door Sensor Offline'">
                              <span class="w-1.5 h-1.5 rounded-full" [ngClass]="isDeviceOnline(room.doorSensorDevice) ? 'bg-blue-500' : 'bg-red-500'"></span>
                              Sensor
                            </span>
                          }
                          @if (room.accessMode === 'none' || !room.accessMode) {
                            <span class="text-[10px] text-slate-400 font-medium italic">Standard</span>
                          }
                        </div>
                      </td>
                      <td class="px-6 py-4 text-sm">
                        <div class="flex flex-wrap gap-3">
                          @if (getPrimaryLogDevice(room)) {
                            <button
                              (click)="openDeviceLogs(room)"
                              class="font-medium text-indigo-600 hover:text-indigo-700"
                            >
                              Logs
                            </button>
                          }
                          <button
                            (click)="editRoom(room)"
                            class="text-blue-600 hover:text-blue-700 font-medium"
                          >
                            Edit
                          </button>
                          <button
                            (click)="deleteRoom(room._id)"
                            class="text-red-600 hover:text-red-700 font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
          <div class="flex items-center justify-between px-6 py-4 border-t bg-slate-50">
            <p class="text-sm text-slate-500">
              Showing {{ roomPageStartLabel() }}-{{ roomPageEndLabel() }} of {{ filteredRooms().length }} rooms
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
        </div>
      }

      @if (activeTab() === 'operations') {
        <div class="space-y-4 rounded-xl bg-white p-6 shadow-md">
          <div class="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h2 class="text-2xl font-bold text-slate-900">Room Operations Queue</h2>
              <p class="mt-1 text-sm text-slate-500">
                Checkout cleaning tasks are created automatically after checkout. Assign housekeeping, inspections, and maintenance from here.
              </p>
            </div>
            <div class="flex flex-col gap-3 md:flex-row">
              <select
                [(ngModel)]="selectedTaskType"
                (change)="loadRoomTasks()"
                class="rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Task Types</option>
                <option value="checkout-cleaning">Checkout Cleaning</option>
                <option value="stayover-cleaning">Stayover Cleaning</option>
                <option value="deep-cleaning">Deep Cleaning</option>
                <option value="maintenance">Maintenance</option>
                <option value="inspection">Inspection</option>
                <option value="minibar-restock">Minibar Restock</option>
              </select>
              <select
                [(ngModel)]="selectedTaskStatus"
                (change)="loadRoomTasks()"
                class="rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Statuses</option>
                <option value="open">Open</option>
                <option value="assigned">Assigned</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <button
                (click)="openTaskModal()"
                class="rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-800"
              >
                Create Room Task
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div class="rounded-lg bg-slate-50 p-4">
              <p class="text-sm text-slate-500">Open Tasks</p>
              <p class="mt-2 text-2xl font-bold text-slate-900">{{ countTasksByStatus('open') + countTasksByStatus('assigned') + countTasksByStatus('in-progress') }}</p>
            </div>
            <div class="rounded-lg bg-amber-50 p-4">
              <p class="text-sm text-slate-500">Cleaning Tasks</p>
              <p class="mt-2 text-2xl font-bold text-amber-700">{{ countTasksByType('checkout-cleaning') + countTasksByType('stayover-cleaning') + countTasksByType('deep-cleaning') }}</p>
            </div>
            <div class="rounded-lg bg-red-50 p-4">
              <p class="text-sm text-slate-500">Maintenance Tasks</p>
              <p class="mt-2 text-2xl font-bold text-red-700">{{ countTasksByType('maintenance') }}</p>
            </div>
            <div class="rounded-lg bg-emerald-50 p-4">
              <p class="text-sm text-slate-500">Completed</p>
              <p class="mt-2 text-2xl font-bold text-emerald-700">{{ countTasksByStatus('completed') }}</p>
            </div>
          </div>

          <div class="overflow-x-auto rounded-lg border border-slate-200">
            <table class="w-full min-w-[1180px]">
              <thead class="border-b border-slate-200 bg-slate-100">
                <tr>
                  <th class="px-5 py-3 text-left text-sm font-semibold text-slate-900">Room</th>
                  <th class="px-5 py-3 text-left text-sm font-semibold text-slate-900">Task</th>
                  <th class="px-5 py-3 text-left text-sm font-semibold text-slate-900">Scheduled</th>
                  <th class="px-5 py-3 text-left text-sm font-semibold text-slate-900">Priority</th>
                  <th class="px-5 py-3 text-left text-sm font-semibold text-slate-900">Assigned</th>
                  <th class="px-5 py-3 text-left text-sm font-semibold text-slate-900">Status</th>
                  <th class="px-5 py-3 text-left text-sm font-semibold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                @if (roomTasks().length === 0) {
                  <tr>
                    <td colspan="7" class="px-5 py-8 text-center text-slate-500">No room tasks found for the current filter.</td>
                  </tr>
                } @else {
                  @for (task of paginatedRoomTasks(); track task._id) {
                    <tr>
                      <td class="px-5 py-4">
                        <p class="font-medium text-slate-900">{{ task.roomNumber }}</p>
                        <p class="text-xs text-slate-500">Source: {{ formatTaskLabel(task.source || 'manual') }}</p>
                      </td>
                      <td class="px-5 py-4">
                        <p class="font-medium text-slate-900">{{ task.title }}</p>
                        <p class="mt-1 text-xs text-slate-500">{{ formatTaskLabel(task.taskType) }}</p>
                      </td>
                      <td class="px-5 py-4 text-sm text-slate-600">
                        <p>{{ formatDate(task.scheduledDate) }}</p>
                        @if (task.booking && $any(task.booking).bookingNumber) {
                          <p class="mt-1 text-xs text-slate-400">Booking {{ $any(task.booking).bookingNumber }}</p>
                        }
                      </td>
                      <td class="px-5 py-4 text-sm">
                        <span class="rounded-full px-3 py-1 text-xs font-semibold"
                          [ngClass]="{
                            'bg-slate-100 text-slate-700': task.priority === 'low',
                            'bg-blue-100 text-blue-700': task.priority === 'medium',
                            'bg-amber-100 text-amber-700': task.priority === 'high',
                            'bg-red-100 text-red-700': task.priority === 'critical'
                          }"
                        >
                          {{ task.priority | titlecase }}
                        </span>
                      </td>
                      <td class="px-5 py-4">
                        <select
                          [ngModel]="assignedStaffId(task)"
                          (ngModelChange)="assignTask(task, $event)"
                          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Unassigned</option>
                          @for (staff of staffOptionsForTask(task); track staff?._id || $index) {
                            <option [value]="staff?._id">{{ staff?.name }} · {{ formatTaskLabel(staff?.position || 'Staff') }}</option>
                          }
                        </select>
                      </td>
                      <td class="px-5 py-4">
                        <span class="rounded-full px-3 py-1 text-xs font-semibold"
                          [ngClass]="{
                            'bg-slate-100 text-slate-700': task.status === 'open',
                            'bg-sky-100 text-sky-700': task.status === 'assigned',
                            'bg-amber-100 text-amber-700': task.status === 'in-progress',
                            'bg-emerald-100 text-emerald-700': task.status === 'completed',
                            'bg-red-100 text-red-700': task.status === 'cancelled'
                          }"
                        >
                          {{ formatTaskLabel(task.status) }}
                        </span>
                      </td>
                      <td class="px-5 py-4">
                        <div class="flex flex-wrap gap-2">
                          @if (task.status !== 'completed') {
                            <button (click)="markTaskStatus(task, 'in-progress')" class="text-sm font-medium text-blue-600 hover:text-blue-700">Start</button>
                            <button (click)="markTaskStatus(task, 'completed')" class="text-sm font-medium text-emerald-600 hover:text-emerald-700">Complete</button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
          <div class="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-5 py-4">
            <p class="text-sm text-slate-500">
              Showing {{ taskPageStartLabel() }}-{{ taskPageEndLabel() }} of {{ roomTasks().length }} tasks
            </p>
            <div class="flex items-center gap-2">
              <button
                (click)="goToTaskPage(taskCurrentPage() - 1)"
                [disabled]="taskCurrentPage() === 1"
                class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span class="text-sm font-medium text-slate-700">Page {{ taskCurrentPage() }} of {{ totalTaskPages() }}</span>
              <button
                (click)="goToTaskPage(taskCurrentPage() + 1)"
                [disabled]="taskCurrentPage() === totalTaskPages()"
                class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      }

      @if (showDeviceLogsModal()) {
        <div class="fixed inset-0 z-50 bg-slate-950/55">
          <button
            (click)="closeDeviceLogs()"
            class="absolute inset-0 h-full w-full cursor-default"
            aria-label="Close device logs drawer"
          ></button>
          <div class="absolute top-0 right-0 flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">
            <div class="flex items-center justify-between border-b border-sky-100 bg-sky-50 px-6 py-5">
              <div>
                <p class="text-xs font-bold uppercase tracking-[0.18em] text-sky-700">SmartLocks / Devices Logs</p>
                <h3 class="mt-1 text-xl font-black tracking-tight text-slate-900">
                  {{ getDeviceDisplayName(selectedLogDevice()) }}
                </h3>
                <p class="mt-1 text-sm text-slate-500">{{ getDeviceTypeLabel(selectedLogDevice()?.deviceType || '') }}</p>
              </div>
              <button
                (click)="closeDeviceLogs()"
                class="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div class="border-b border-slate-200 px-6 py-4">
              <div class="flex items-center justify-between gap-4">
                <p class="text-sm font-medium text-slate-500">{{ getVisibleLogTotal() }} entries</p>
                @if (!isLoadingDeviceLogs() && getVisibleLogTotal() > logPageSize) {
                  <div class="flex items-center gap-2 text-sm">
                    <button
                      (click)="previousLogsPage()"
                      [disabled]="logsPage() === 1"
                      class="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <span class="font-semibold text-slate-600">Page {{ logsPage() }} / {{ getLogsPageCount() }}</span>
                    <button
                      (click)="nextLogsPage()"
                      [disabled]="logsPage() >= getLogsPageCount()"
                      class="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                }
              </div>
            </div>

            <div class="flex-1 overflow-y-auto px-6 py-5">
              @if (isLoadingDeviceLogs()) {
                <p class="text-sm font-semibold text-slate-500">Loading logs...</p>
              } @else if (roomDeviceLogs().length === 0) {
                <div class="rounded-2xl bg-slate-50 px-5 py-6 text-sm font-medium text-slate-500">
                  {{ deviceLogsMessage() || 'No logs available for this device.' }}
                </div>
              } @else {
                <div class="overflow-x-auto">
                  <table class="w-full text-sm">
                    <thead class="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th class="px-4 py-3 text-left font-bold text-slate-900 uppercase tracking-wider">Status</th>
                        <th class="px-4 py-3 text-left font-bold text-slate-900 uppercase tracking-wider">Time Records Displayed Date</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                      @for (log of getPaginatedRawLogs(); track $index) {
                        <tr class="hover:bg-slate-50">
                          <td class="px-4 py-4">
                            <span class="px-3 py-1 rounded-full text-xs font-bold" [ngClass]="getLogStatusClass(log.value)">
                              {{ formatLogValue(log.value) }}
                            </span>
                          </td>
                          <td class="px-4 py-4 text-slate-600 font-medium">
                            {{ formatLogTimestamp(log.event_time || log.time || log.timestamp) }}
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>
        </div>
      }

      @if (showLockAccessModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div class="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div class="border-b border-slate-200 px-6 py-5">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Smart Lock Access</p>
                  <h2 class="mt-1 text-2xl font-bold text-slate-900">Room {{ selectedLockRoom()?.roomNumber }}</h2>
                  <p class="mt-1 text-sm text-slate-500">
                    Create temporary staff keys, review active grants, and revoke access for this room.
                  </p>
                </div>
                <button
                  (click)="closeLockAccess()"
                  class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>

            <div class="overflow-y-auto px-6 py-5">
              @if (lockAccessMessage()) {
                <div class="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  {{ lockAccessMessage() }}
                </div>
              }

              <div class="grid grid-cols-1 gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
                <div class="space-y-5">
                  <div class="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <h3 class="text-lg font-bold text-slate-900">Assigned Lock</h3>
                    <p class="mt-3 font-mono text-sm text-slate-900">{{ getSmartLockLabel(selectedLockRoom()) }}</p>
                    <p class="mt-2 text-sm" [ngClass]="isDeviceOnline(selectedLockRoom()?.smartLockDevice) ? 'text-emerald-700' : 'text-red-700'">
                      {{ isDeviceOnline(selectedLockRoom()?.smartLockDevice) ? 'Online and ready for key issuance' : 'Offline. Key issuance may fail until the lock reconnects.' }}
                    </p>
                    <button
                      (click)="syncSelectedRoomLockPasswords()"
                      [disabled]="isSyncingLockPasswords() || !selectedLockRoom()?._id"
                      class="mt-4 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      {{ isSyncingLockPasswords() ? 'Syncing Passwords...' : 'Sync Lock Passwords' }}
                    </button>
                  </div>

                  <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 class="text-lg font-bold text-slate-900">Create Temporary Key</h3>
                    <div class="mt-4 space-y-4">
                      <div>
                        <label class="mb-2 block text-sm font-medium text-slate-700">Staff Member</label>
                        <select
                          [(ngModel)]="roomKeyAccessForm.staffId"
                          class="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="">Select staff member</option>
                          @for (staff of eligibleStaffForRoomKeys(); track staff?._id || $index) {
                            <option [value]="staff?._id">{{ staff?.name }} · {{ formatTaskLabel(staff?.position || 'Staff') }}</option>
                          }
                        </select>
                      </div>
                      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <label class="mb-2 block text-sm font-medium text-slate-700">Valid From</label>
                          <input
                            type="datetime-local"
                            [(ngModel)]="roomKeyAccessForm.validFrom"
                            class="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                        <div>
                          <label class="mb-2 block text-sm font-medium text-slate-700">Valid Until</label>
                          <input
                            type="datetime-local"
                            [(ngModel)]="roomKeyAccessForm.validUntil"
                            class="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                      </div>
                      <p class="text-xs text-slate-500">
                        Times are entered in your current time zone: <span class="font-medium text-slate-700">{{ getCurrentTimeZoneLabel() }}</span>
                      </p>
                      <div>
                        <label class="mb-2 block text-sm font-medium text-slate-700">Tuya Lock Time Zone</label>
                        <input
                          type="text"
                          [(ngModel)]="roomKeyAccessForm.timeZone"
                          placeholder="Europe/Helsinki"
                          class="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <p class="mt-2 text-xs text-slate-500">
                          This value is sent to Tuya as the password time zone. Use an IANA zone like <span class="font-medium text-slate-700">Europe/Helsinki</span>.
                        </p>
                      </div>
                      <div>
                        <label class="mb-2 block text-sm font-medium text-slate-700">Notes</label>
                        <textarea
                          [(ngModel)]="roomKeyAccessForm.notes"
                          rows="3"
                          placeholder="Reason for temporary access"
                          class="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        ></textarea>
                      </div>
                      <button
                        (click)="assignRoomKeyAccess()"
                        [disabled]="isAssigningLockAccess() || !selectedLockRoom()?._id"
                        class="w-full rounded-lg bg-emerald-600 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {{ isAssigningLockAccess() ? 'Assigning Key...' : 'Assign Temporary Key' }}
                      </button>
                    </div>
                  </div>
                </div>

                <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div class="flex items-center justify-between gap-4">
                    <div>
                      <h3 class="text-lg font-bold text-slate-900">Active Room Grants</h3>
                      <p class="mt-1 text-sm text-slate-500">Only active staff grants for this room are listed here.</p>
                    </div>
                    <button
                      (click)="reloadLockAccessData()"
                      [disabled]="isLoadingLockAccess()"
                      class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      Refresh
                    </button>
                  </div>

                  @if (isLoadingLockAccess()) {
                    <div class="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-slate-500">
                      Loading active grants...
                    </div>
                  } @else if (roomAccessGrants().length === 0) {
                    <div class="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
                      No active temporary keys for this room.
                    </div>
                  } @else {
                    <div class="mt-5 space-y-3">
                      @for (grant of roomAccessGrants(); track grant._id) {
                        <div class="rounded-xl border border-slate-200 p-4">
                          <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div>
                              <p class="font-semibold text-slate-900">{{ grant.subjectStaff?.name || 'Unknown staff member' }}</p>
                              <p class="mt-1 text-sm text-slate-500">{{ grant.subjectStaff?.position || 'Staff' }} · {{ grant.subjectStaff?.department || 'Operations' }}</p>
                              <div class="mt-3 flex flex-wrap items-center gap-2">
                                <span
                                  class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
                                  [class]="getGrantReadinessBadgeClass(grant)"
                                >
                                  {{ getGrantReadinessLabel(grant) }}
                                </span>
                                @if (shouldShowGrantStatusCheck(grant)) {
                                  <button
                                    (click)="refreshGrantStatus(grant._id)"
                                    [disabled]="refreshingGrantId() === grant._id"
                                    class="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                                  >
                                    {{ refreshingGrantId() === grant._id ? 'Checking...' : 'Check Lock Status' }}
                                  </button>
                                }
                                @if (shouldShowGrantAllocation(grant)) {
                                  <button
                                    (click)="allocateGrantPassword(grant._id)"
                                    [disabled]="allocatingGrantId() === grant._id"
                                    class="rounded-lg border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                                  >
                                    {{ allocatingGrantId() === grant._id ? 'Linking...' : 'Link To Lock User' }}
                                  </button>
                                }
                              </div>
                              <div class="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-600 md:grid-cols-2">
                                <p>Access code: <span class="font-mono font-medium text-slate-900">{{ grant.accessCode || 'Issued' }}</span></p>
                                <p>Device: <span class="font-medium text-slate-900">{{ grant.device?.deviceId || getSmartLockLabel(selectedLockRoom()) }}</span></p>
                                <p>Valid from: <span class="font-medium text-slate-900">{{ formatDateTimeWithTimeZone(grant.validFrom, grant.metadata?.timeZone) }}</span></p>
                                <p>Valid until: <span class="font-medium text-slate-900">{{ formatDateTimeWithTimeZone(grant.validUntil, grant.metadata?.timeZone) }}</span></p>
                              </div>
                              <p class="mt-2 text-xs text-slate-500">
                                Tuya time zone: <span class="font-medium text-slate-700">{{ grant.metadata?.timeZone || 'Not set' }}</span>
                              </p>
                              @if (grant.metadata?.tuyaIdentity?.unlockSn) {
                                <p class="mt-1 text-xs text-slate-500">
                                  Lock user slot: <span class="font-medium text-slate-700">{{ grant.metadata?.tuyaIdentity?.unlockType || 'password' }} #{{ grant.metadata?.tuyaIdentity?.unlockSn }}</span>
                                </p>
                              }
                              @if (grant.metadata?.notes) {
                                <p class="mt-3 text-sm text-slate-500">{{ grant.metadata?.notes }}</p>
                              }
                            </div>
                            <button
                              (click)="revokeRoomGrant(grant._id)"
                              [disabled]="isRevokingLockAccess()"
                              class="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                            >
                              Revoke
                            </button>
                          </div>
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Add/Edit Room Modal -->
      @if (showRoomModal()) {
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 class="text-2xl font-bold text-slate-900 mb-6">
              {{ isEditing() ? 'Edit Room' : 'Add New Room' }}
            </h2>

            <form (ngSubmit)="saveRoom()" class="space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Room Number -->
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-2">Room Number *</label>
                  <input
                    type="text"
                    [(ngModel)]="newRoom.roomNumber"
                    name="roomNumber"
                    placeholder="e.g., 101"
                    class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <!-- Room Type -->
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-2">Room Type *</label>
                  <select
                    [(ngModel)]="newRoom.roomType"
                    name="roomType"
                    class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="single">Single</option>
                    <option value="double">Double</option>
                    <option value="suite">Suite</option>
                    <option value="deluxe">Deluxe</option>
                    <option value="villa">Villa</option>
                  </select>
                </div>

                <!-- Floor -->
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-2">Floor *</label>
                  <input
                    type="number"
                    [(ngModel)]="newRoom.floor"
                    name="floor"
                    placeholder="e.g., 1"
                    class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <!-- Capacity -->
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-2">Capacity *</label>
                  <input
                    type="number"
                    [(ngModel)]="newRoom.capacity"
                    name="capacity"
                    placeholder="e.g., 2"
                    class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <!-- Price Per Night -->
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-2">Price Per Night *</label>
                  <input
                    type="number"
                    [(ngModel)]="newRoom.pricePerNight"
                    name="pricePerNight"
                    placeholder="e.g., 150"
                    class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <!-- Status -->
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-2">Status *</label>
                  <select
                    [(ngModel)]="newRoom.status"
                    name="status"
                    class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="available">Available</option>
                    <option value="occupied">Occupied</option>
                    <option value="reserved">Reserved</option>
                    <option value="cleaning">Cleaning</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              <!-- Room Images -->
              <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Room Images</label>

                @if (isUploadingImages()) {
                  <div class="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div class="flex items-center gap-2">
                      <div class="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                      <span class="text-sm font-medium text-blue-900">Uploading images...</span>
                    </div>
                  </div>
                }

                <div
                  class="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition"
                  (dragover)="$event.preventDefault(); isDragging.set(true)"
                  (dragleave)="isDragging.set(false)"
                  (drop)="onDropImages($event)"
                  [class.border-blue-500]="isDragging()"
                  [class.bg-blue-50]="isDragging()"
                  [class.opacity-50]="isUploadingImages()"
                  [class.pointer-events-none]="isUploadingImages()"
                >
                  <input
                    #imageInput
                    type="file"
                    multiple
                    accept="image/*"
                    (change)="onImageSelected($event)"
                    [disabled]="isUploadingImages()"
                    style="display: none"
                    class="hidden"
                  />
                  <div (click)="imageInput.click()" [class.cursor-not-allowed]="isUploadingImages()">
                    <p class="text-sm font-medium text-slate-700">Click to upload or drag and drop</p>
                    <p class="text-xs text-slate-500 mt-1">PNG, JPG, GIF up to 10MB each</p>
                  </div>
                </div>

                @if (newRoom.images && newRoom.images.length > 0) {
                  <div class="mt-4">
                    <label class="block text-sm font-medium text-slate-700 mb-3">Room Images ({{ newRoom.images.length }})</label>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                      @for (img of newRoom.images; track img) {
                        <div class="relative group">
                          <img [src]="img" alt="Room image" class="w-full h-24 object-cover rounded-lg border-2 border-slate-300 group-hover:opacity-75 transition" />
                          <button
                            type="button"
                            (click)="removeImage(img)"
                            [disabled]="isUploadingImages()"
                            class="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 text-white opacity-0 group-hover:opacity-100 transition rounded-lg disabled:opacity-50"
                          >
                            <span class="text-2xl">×</span>
                          </button>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>

              <!-- Description -->
              <div>
                <label class="block text-sm font-medium text-slate-700 mb-2">Description</label>
                <textarea
                  [(ngModel)]="newRoom.description"
                  name="description"
                  placeholder="Room description and special features..."
                  rows="3"
                  class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>


              <!-- Modal Actions -->
              <div class="flex justify-end gap-3">
                <button
                  type="button"
                  (click)="closeRoomModal()"
                  class="px-6 py-2 border border-slate-300 rounded-lg font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  class="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
                >
                  {{ isEditing() ? 'Update Room' : 'Create Room' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (showTaskModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div class="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-2xl">
            <div class="flex items-start justify-between gap-4">
              <div>
                <h2 class="text-2xl font-bold text-slate-900">Create Room Task</h2>
                <p class="mt-1 text-sm text-slate-500">Use this for manual maintenance, inspections, restocking, or planned cleaning.</p>
              </div>
              <button (click)="closeTaskModal()" class="text-xl text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form (ngSubmit)="saveTask()" class="mt-6 space-y-5">
              <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label class="mb-2 block text-sm font-medium text-slate-700">Room *</label>
                  <select [(ngModel)]="newTask.roomId" name="roomId" required class="w-full rounded-lg border border-slate-300 px-4 py-2">
                    <option value="">Select room</option>
                    @for (room of rooms(); track room._id) {
                      <option [value]="room._id">{{ room.roomNumber }} · Floor {{ room.floor }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="mb-2 block text-sm font-medium text-slate-700">Task Type *</label>
                  <select [(ngModel)]="newTask.taskType" name="taskType" required class="w-full rounded-lg border border-slate-300 px-4 py-2">
                    <option value="checkout-cleaning">Checkout Cleaning</option>
                    <option value="stayover-cleaning">Stayover Cleaning</option>
                    <option value="deep-cleaning">Deep Cleaning</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inspection">Inspection</option>
                    <option value="minibar-restock">Minibar Restock</option>
                  </select>
                </div>
                <div>
                  <label class="mb-2 block text-sm font-medium text-slate-700">Scheduled Date *</label>
                  <input [(ngModel)]="newTask.scheduledDate" name="scheduledDate" type="date" required class="w-full rounded-lg border border-slate-300 px-4 py-2" />
                </div>
                <div>
                  <label class="mb-2 block text-sm font-medium text-slate-700">Priority</label>
                  <select [(ngModel)]="newTask.priority" name="priority" class="w-full rounded-lg border border-slate-300 px-4 py-2">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="mb-2 block text-sm font-medium text-slate-700">Title</label>
                <input [(ngModel)]="newTask.title" name="title" class="w-full rounded-lg border border-slate-300 px-4 py-2" />
              </div>

              <div>
                <label class="mb-2 block text-sm font-medium text-slate-700">Description</label>
                <textarea [(ngModel)]="newTask.description" name="description" rows="3" class="w-full rounded-lg border border-slate-300 px-4 py-2"></textarea>
              </div>

              <div>
                <label class="mb-2 block text-sm font-medium text-slate-700">Assign To</label>
                <select [(ngModel)]="newTask.assignedStaffId" name="assignedStaffId" class="w-full rounded-lg border border-slate-300 px-4 py-2">
                  <option value="">Leave unassigned</option>
                  @for (staff of staffOptionsForTaskType(newTask.taskType); track staff?._id || $index) {
                    <option [value]="staff?._id">{{ staff?.name }} · {{ formatTaskLabel(staff?.position || 'Staff') }}</option>
                  }
                </select>
              </div>

              <div class="flex justify-end gap-3">
                <button type="button" (click)="closeTaskModal()" class="rounded-lg border border-slate-300 px-5 py-2 font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" class="rounded-lg bg-slate-900 px-5 py-2 font-medium text-white hover:bg-slate-800">Create Task</button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Success/Error Messages -->
      @if (successMessage()) {
        <div class="fixed bottom-4 right-4 bg-emerald-100 border border-emerald-400 text-emerald-700 px-6 py-4 rounded-lg shadow-lg">
          {{ successMessage() }}
        </div>
      }
      @if (errorMessage()) {
        <div class="fixed bottom-4 right-4 bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg shadow-lg">
          {{ errorMessage() }}
        </div>
      }
    </div>
  `,
  styles: [`
    .currency-prefix {
      margin-right: 2px;
    }
  `]
})
export class HotelRoomsComponent implements OnInit {
  activeTab = signal<'inventory' | 'operations'>('inventory');
  rooms = signal<Room[]>([]);
  filteredRooms = signal<Room[]>([]);
  paginatedRooms = signal<Room[]>([]);
  roomTasks = signal<RoomTask[]>([]);
  paginatedRoomTasks = signal<RoomTask[]>([]);
  staffOptions = signal<StaffOption[]>([]);
  roomDeviceLogs = signal<DeviceLog[]>([]);
  smartLockLogGrants = signal<SmartAccessGrantRecord[]>([]);
  roomAccessGrants = signal<SmartAccessGrantRecord[]>([]);
  hotelAccessGrants = signal<SmartAccessGrantRecord[]>([]);
  paginatedHotelAccessGrants = signal<SmartAccessGrantRecord[]>([]);
  roomTuyaPasswords = signal<RoomTuyaPasswordRecord[]>([]);
  selectedKeysRoomId = signal<string>('');
  selectedLogRoom = signal<Room | null>(null);
  selectedLogDevice = signal<Device | null>(null);
  selectedLockRoom = signal<Room | null>(null);
  showRoomModal = signal(false);
  showTaskModal = signal(false);
  showDeviceLogsModal = signal(false);
  showLockAccessModal = signal(false); // No longer used in hotel dashboard, but kept for potential read-only use if needed.
  isEditing = signal(false);
  searchQuery = signal('');
  selectedType = signal('');
  selectedStatus = signal('');
  selectedTaskType = signal('');
  selectedTaskStatus = signal('');
  successMessage = signal('');
  errorMessage = signal('');
  totalRoomsCount = signal(0);
  isLoading = signal(false);
  isLoadingDeviceLogs = signal(false);
  isLoadingLockAccess = signal(false);
  isLoadingHotelKeys = signal(false);
  isLoadingRoomTuyaPasswords = signal(false);
  isAssigningLockAccess = signal(false);
  isRevokingLockAccess = signal(false);
  isSyncingLockPasswords = signal(false);
  refreshingGrantId = signal<string | null>(null);
  allocatingGrantId = signal<string | null>(null);
  smartLockRemoteUnlockActionLoading = signal<'unlock' | null>(null);
  deletingTuyaPasswordId = signal<string | null>(null);
  isUploadingImages = signal(false);
  isDragging = signal(false);
  logsPage = signal(1);
  deviceLogsMessage = signal('');
  smartLockRemoteUnlockMessage = signal('');
  lockAccessMessage = signal('');
  hotelKeysMessage = signal('');
  roomTuyaPasswordsMessage = signal('');
  currentPage = 1;
  taskPage = 1;
  hotelKeysPage = 1;
  readonly itemsPerPage = 10;
  readonly taskItemsPerPage = 8;
  readonly hotelKeysItemsPerPage = 10;
  readonly logPageSize = 10;

  newRoom: Room = this.getEmptyRoom();
  newTask = this.getEmptyTask();
  roomKeyAccessForm: RoomKeyAccessForm = this.getEmptyRoomKeyAccessForm();

  private hotelId: string = '';

  constructor(
    private hotelService: HotelService,
    private authService: AuthService,
    private imageUploadService: ImageUploadService
  ) {}

  ngOnInit() {
    // Try to get hotelId, fallback to userId for backward compatibility with existing sessions
    this.hotelId = localStorage.getItem('hotelId') || localStorage.getItem('userId') || '';
    this.loadRooms();
  }

  loadRooms() {
    if (!this.hotelId) {
      this.errorMessage.set('Hotel ID not found');
      return;
    }

    this.isLoading.set(true);
    forkJoin({
      rooms: this.hotelService.getRooms(1, 1000),
      bookings: this.hotelService.getHotelBookings(1, 2000),
      staff: this.hotelService.getStaff(1, 200, 'active'),
      deviceAssignments: this.hotelService.getDeviceAssignments()
    }).subscribe({
      next: ({ rooms: response, bookings: bookingsResponse, staff: staffResponse, deviceAssignments: assignmentsResponse }: any) => {
        this.isLoading.set(false);
        if (response.status === 'success' && response.data) {
          const bookings = bookingsResponse.status === 'success' && Array.isArray(bookingsResponse.data)
            ? bookingsResponse.data
            : [];

          const assignmentMap = assignmentsResponse?.status === 'success' && assignmentsResponse.data?.assignmentMap
            ? assignmentsResponse.data.assignmentMap
            : {};

          const syncedRooms = response.data.map((room: Room) => {
            const assignment = room._id ? assignmentMap[room._id] : null;
            return this.mapRoomWithBookingStatus(room, bookings, assignment);
          });
          this.rooms.set(syncedRooms);
          this.totalRoomsCount.set(response.pagination?.total || syncedRooms.length);
          this.staffOptions.set(
            staffResponse.status === 'success' && Array.isArray(staffResponse.data)
              ? staffResponse.data
              : []
          );
          this.errorMessage.set('');
          this.filterRooms();
          this.loadRoomTasks();
          this.loadHotelSmartKeys();
        } else {
          // Fallback to empty array if no data
          this.rooms.set([]);
          this.staffOptions.set([]);
          this.filterRooms();
          this.loadRoomTasks();
          this.loadHotelSmartKeys();
        }
      },
      error: (error: any) => {
        this.isLoading.set(false);
        console.error('Error loading rooms:', error);
        this.errorMessage.set('Failed to load rooms. Please try again later.');
        // Keep existing rooms in case of error
        this.filterRooms();
        this.loadHotelSmartKeys();
      }
    });
  }

  filterRooms() {
    let filtered = this.rooms();

    if (this.searchQuery()) {
      filtered = filtered.filter(r =>
        r.roomNumber.toLowerCase().includes(this.searchQuery().toLowerCase())
      );
    }

    if (this.selectedType()) {
      filtered = filtered.filter(r => r.roomType === this.selectedType());
    }

    if (this.selectedStatus()) {
      filtered = filtered.filter(r => (r.displayStatus || r.status) === this.selectedStatus());
    }

    this.filteredRooms.set(filtered);
    this.currentPage = 1;
    this.updatePaginatedRooms();
  }

  countByStatus(status: string): number {
    return this.rooms().filter(r => (r.displayStatus || r.status) === status).length;
  }

  smartLockRooms(): Room[] {
    return this.rooms().filter((room) => this.hasSmartLock(room));
  }

  loadHotelSmartKeys(): void {
    this.isLoadingHotelKeys.set(true);
    this.hotelKeysMessage.set('');
    this.hotelService.getSmartAccessGrants('staff', 'active').subscribe({
      next: (response: any) => {
        const grants = Array.isArray(response?.data) ? response.data : [];
        this.hotelAccessGrants.set(grants);
        this.hotelKeysPage = 1;
        this.updatePaginatedHotelKeys();
        if (response?.status !== 'success') {
          this.hotelKeysMessage.set(response?.message || 'Unable to load temporary keys.');
        }
        this.isLoadingHotelKeys.set(false);
      },
      error: (error: any) => {
        console.error('Error loading hotel smart keys:', error);
        this.hotelAccessGrants.set([]);
        this.updatePaginatedHotelKeys();
        this.hotelKeysMessage.set(error?.error?.message || 'Failed to load temporary keys.');
        this.isLoadingHotelKeys.set(false);
      }
    });
  }

  countHotelKeysByReadiness(type: 'ready' | 'pending' | 'failed'): number {
    return this.hotelAccessGrants().filter((grant) => {
      const label = this.getGrantReadinessLabel(grant).toLowerCase();
      if (type === 'ready') return label.includes('ready');
      if (type === 'pending') return label.includes('pending');
      return label.includes('failed') || label.includes('capacity') || label.includes('conflict') || label.includes('exists');
    }).length;
  }

  getGrantLockSlotLabel(grant: SmartAccessGrantRecord): string {
    const identity = grant.metadata?.tuyaIdentity;
    if (!identity?.unlockSn) {
      return 'Not linked';
    }
    return `${identity.unlockType || 'password'} #${identity.unlockSn}`;
  }

  revokeHotelKeyGrant(grantId?: string): void {
    if (!grantId) {
      return;
    }

    this.isRevokingLockAccess.set(true);
    this.hotelService.revokeSmartAccessGrant(grantId).subscribe({
      next: (response: any) => {
        this.isRevokingLockAccess.set(false);
        if (response.status === 'success') {
          this.flashSuccess('Temporary smart key revoked successfully.');
          this.loadHotelSmartKeys();
          if (this.showLockAccessModal()) {
            this.reloadLockAccessData();
          }
          return;
        }

        this.errorMessage.set(response.message || 'Failed to revoke temporary smart key.');
      },
      error: (error: any) => {
        this.isRevokingLockAccess.set(false);
        console.error('Error revoking hotel smart key:', error);
        this.errorMessage.set(error?.error?.message || 'Failed to revoke temporary smart key.');
      }
    });
  }

  onKeysRoomChange(roomId: string): void {
    this.selectedKeysRoomId.set(roomId || '');
    this.roomTuyaPasswords.set([]);
    this.roomTuyaPasswordsMessage.set('');
    if (roomId) {
      this.refreshSelectedRoomTuyaPasswords();
    }
  }

  refreshSelectedRoomTuyaPasswords(): void {
    const roomId = this.selectedKeysRoomId();
    if (!roomId) {
      this.roomTuyaPasswords.set([]);
      this.roomTuyaPasswordsMessage.set('Select a smart-lock room to inspect its Tuya password records.');
      return;
    }

    this.isLoadingRoomTuyaPasswords.set(true);
    this.roomTuyaPasswordsMessage.set('');
    this.hotelService.getRoomTuyaPasswords(roomId).subscribe({
      next: (response: any) => {
        const records = Array.isArray(response?.data?.records) ? response.data.records : [];
        const hiddenInactiveCount = Number(response?.data?.hiddenInactiveCount || 0);
        this.roomTuyaPasswords.set(records);
        if (response?.status === 'success') {
          const orphanedCount = records.filter((record: RoomTuyaPasswordRecord) => record.orphaned).length;
          this.roomTuyaPasswordsMessage.set(
            orphanedCount > 0 || hiddenInactiveCount > 0
              ? `Loaded ${records.length} active lock password records. ${orphanedCount} look orphaned and can be deleted directly from Tuya.${hiddenInactiveCount > 0 ? ` ${hiddenInactiveCount} inactive/deleted records were hidden.` : ''}`
              : `Loaded ${records.length} active lock password records.`
          );
        } else {
          this.roomTuyaPasswordsMessage.set(response?.message || 'Unable to load lock password records.');
        }
        this.isLoadingRoomTuyaPasswords.set(false);
      },
      error: (error: any) => {
        console.error('Error loading room Tuya passwords:', error);
        this.roomTuyaPasswords.set([]);
        this.roomTuyaPasswordsMessage.set(error?.error?.message || 'Failed to load lock password records.');
        this.isLoadingRoomTuyaPasswords.set(false);
      }
    });
  }

  deleteRoomTuyaPassword(record: RoomTuyaPasswordRecord): void {
    const roomId = this.selectedKeysRoomId();
    if (!roomId || !record?.passwordId) {
      return;
    }

    this.deletingTuyaPasswordId.set(record.passwordId);
    this.hotelService.deleteRoomTuyaPassword(roomId, record.passwordId, record.provisioningMethod).subscribe({
      next: (response: any) => {
        this.deletingTuyaPasswordId.set(null);
        if (response?.status === 'success') {
          this.flashSuccess('Lock password deleted from Tuya successfully.');
          this.roomTuyaPasswords.set(
            this.roomTuyaPasswords().filter((item) => item.passwordId !== record.passwordId)
          );
          this.roomTuyaPasswordsMessage.set(
            'Delete accepted by Tuya. The lock password list will refresh automatically to confirm the device state.'
          );
          setTimeout(() => this.refreshSelectedRoomTuyaPasswords(), 3000);
          this.loadHotelSmartKeys();
          if (this.showLockAccessModal()) {
            this.reloadLockAccessData();
          }
          return;
        }

        this.roomTuyaPasswordsMessage.set(response?.message || 'Failed to delete lock password.');
      },
      error: (error: any) => {
        this.deletingTuyaPasswordId.set(null);
        console.error('Error deleting room Tuya password:', error);
        this.roomTuyaPasswordsMessage.set(error?.error?.message || 'Failed to delete lock password.');
      }
    });
  }

  isDeviceOnline(device: RoomDeviceReference): boolean {
    return this.isDeviceReference(device) ? device.status : false;
  }

  isSmartLockDevice(device: RoomDeviceReference): boolean {
    return String(this.toDevice(device)?.deviceType || '').toLowerCase() === 'smart_lock';
  }

  hasSmartLock(room: Room | null | undefined): boolean {
    return !!this.getSmartLockDevice(room);
  }

  getPrimaryLogDevice(room: Room | null | undefined): Device | null {
    return this.getSmartLockDevice(room) || this.getDoorSensorDevice(room);
  }

  getPrimaryLogDeviceLabel(room: Room | null | undefined): string {
    const device = this.getPrimaryLogDevice(room);
    if (!device) return 'No Assigned Device';
    return `${device.deviceId || 'Unknown'} · ${this.formatTaskLabel(device.deviceType || 'device')}`;
  }

  getSmartLockLabel(room: Room | null | undefined): string {
    const device = this.getSmartLockDevice(room);
    return device?.deviceId || 'No smart lock assigned';
  }

  eligibleStaffForRoomKeys(): StaffOption[] {
    const eligiblePositions = ['manager', 'receptionist', 'housekeeping', 'housekeeper', 'maintenance', 'security'];
    return this.staffOptions().filter((member) =>
      eligiblePositions.includes(member.position)
    );
  }

  getRoomScopedActiveGrants(roomId?: string): SmartAccessGrantRecord[] {
    if (!roomId) return [];
    return this.roomAccessGrants().filter((grant) =>
      grant.status === 'active' && (grant.room?._id === roomId)
    );
  }

  getGrantReadinessLabel(grant: SmartAccessGrantRecord): string {
    const deliveryStatus = grant.metadata?.tuyaPasswordStatus?.delivery_status;
    const phase = grant.metadata?.tuyaPasswordStatus?.phase;
    const settled = grant.metadata?.tuyaPasswordStatusSettled;

    if (deliveryStatus === 2 || phase === 2) return 'Ready on Lock';
    if (deliveryStatus === 3 || phase === 5 || phase === 7) return 'Failed on Lock';
    if (deliveryStatus === 4) return 'Already Exists';
    if (deliveryStatus === 5) return 'Lock Capacity Reached';
    if (deliveryStatus === 6) return 'Schedule Conflict';
    if (deliveryStatus === 1 || phase === 1) {
      return settled ? 'Still Pending on Lock' : 'Pending on Lock';
    }

    return 'Status Unknown';
  }

  getGrantReadinessBadgeClass(grant: SmartAccessGrantRecord): string {
    const label = this.getGrantReadinessLabel(grant);
    if (label === 'Ready on Lock') return 'bg-emerald-100 text-emerald-700';
    if (label === 'Failed on Lock' || label === 'Lock Capacity Reached' || label === 'Schedule Conflict') {
      return 'bg-red-100 text-red-700';
    }
    if (label === 'Already Exists') return 'bg-amber-100 text-amber-700';
    return 'bg-slate-100 text-slate-700';
  }

  shouldShowGrantStatusCheck(grant: SmartAccessGrantRecord): boolean {
    const label = this.getGrantReadinessLabel(grant);
    return label === 'Pending on Lock' || label === 'Still Pending on Lock' || label === 'Status Unknown';
  }

  openDeviceLogs(room: Room): void {
    const device = this.getPrimaryLogDevice(room);
    if (!device) {
      this.deviceLogsMessage.set('No compatible security device is assigned to this room.');
      return;
    }

    const deviceId = device.tuyaDeviceId || device.deviceId;
    if (!deviceId) {
      this.deviceLogsMessage.set('Device logs are unavailable because the device identifier is missing.');
      return;
    }

    this.selectedLogRoom.set(room);
    this.selectedLogDevice.set(device);
    this.showDeviceLogsModal.set(true);
    this.isLoadingDeviceLogs.set(true);
    this.logsPage.set(1);
    this.deviceLogsMessage.set('');
    this.roomDeviceLogs.set([]);
    this.smartLockLogGrants.set([]);
    this.smartLockRemoteUnlockMessage.set('');
    this.loadSelectedDeviceLogs(true);
  }

  closeDeviceLogs(): void {
    this.showDeviceLogsModal.set(false);
    this.logsPage.set(1);
    this.selectedLogRoom.set(null);
    this.selectedLogDevice.set(null);
    this.roomDeviceLogs.set([]);
    this.smartLockLogGrants.set([]);
    this.smartLockRemoteUnlockMessage.set('');
    this.smartLockRemoteUnlockActionLoading.set(null);
    this.deviceLogsMessage.set('');
    this.isLoadingDeviceLogs.set(false);
  }

  private loadSelectedDeviceLogs(includeGrants = false): void {
    const room = this.selectedLogRoom();
    const device = this.selectedLogDevice();
    const deviceId = device?.tuyaDeviceId || device?.deviceId;
    if (!room || !device || !deviceId) {
      this.isLoadingDeviceLogs.set(false);
      return;
    }

    const endTime = Date.now();
    const now = new Date();
    const startTime = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const codes = device.deviceType === 'door_sensor' || device.deviceType === 'motion_sensor'
      ? 'doorcontact_state'
      : undefined;

    const logsRequest = this.hotelService.getDeviceLogs(deviceId, startTime, endTime, codes);
    if (this.isSmartLockDevice(device) && includeGrants) {
      forkJoin({
        logs: logsRequest,
        grants: this.hotelService.getSmartAccessGrants('staff', 'active')
      }).subscribe({
        next: ({ logs: response, grants }: any) => {
          const logs = Array.isArray(response?.logs)
            ? response.logs
            : Array.isArray(response?.data?.logs)
              ? response.data.logs
              : [];
          const activeGrants = Array.isArray(grants?.data) ? grants.data : [];
          this.smartLockLogGrants.set(activeGrants.filter((grant: SmartAccessGrantRecord) => grant.room?._id === room._id));
          this.roomDeviceLogs.set(logs);
          this.deviceLogsMessage.set(response?.message || '');
          this.isLoadingDeviceLogs.set(false);
        },
        error: (error: any) => {
          console.error('Error loading room device logs:', error);
          this.roomDeviceLogs.set([]);
          this.smartLockLogGrants.set([]);
          this.deviceLogsMessage.set(error?.error?.message || 'Failed to load device logs for this room.');
          this.isLoadingDeviceLogs.set(false);
        }
      });
      return;
    }

    logsRequest.subscribe({
      next: (response: any) => {
        const logs = Array.isArray(response?.logs)
          ? response.logs
          : Array.isArray(response?.data?.logs)
            ? response.data.logs
            : [];
        this.roomDeviceLogs.set(logs);
        this.deviceLogsMessage.set(response?.message || '');
        this.isLoadingDeviceLogs.set(false);
      },
      error: (error: any) => {
        console.error('Error loading room device logs:', error);
        this.roomDeviceLogs.set([]);
        this.deviceLogsMessage.set(error?.error?.message || 'Failed to load device logs for this room.');
        this.isLoadingDeviceLogs.set(false);
      }
    });
  }


  remoteUnlockSelectedSmartLock(): void {
    const device = this.selectedLogDevice();
    const deviceId = device?.tuyaDeviceId || device?.deviceId;
    if (!deviceId) {
      this.smartLockRemoteUnlockMessage.set('Smart lock device identifier is missing.');
      return;
    }

    this.smartLockRemoteUnlockActionLoading.set('unlock');
    this.smartLockRemoteUnlockMessage.set('');
    this.hotelService.remoteUnlockDevice(deviceId).subscribe({
      next: (response: any) => {
        this.smartLockRemoteUnlockActionLoading.set(null);
        if (response?.status === 'success') {
          this.smartLockRemoteUnlockMessage.set(response?.message || 'Remote unlock sent successfully.');
          if (this.selectedLogRoom()) {
            this.openDeviceLogs(this.selectedLogRoom()!);
          }
          return;
        }

        this.smartLockRemoteUnlockMessage.set(response?.message || 'Failed to remotely unlock this lock.');
      },
      error: (error: any) => {
        this.smartLockRemoteUnlockActionLoading.set(null);
        this.smartLockRemoteUnlockMessage.set(error?.error?.message || 'Failed to remotely unlock this lock.');
      }
    });
  }

  openLockAccess(room: Room): void {
    if (!room._id || !this.hasSmartLock(room)) {
      this.lockAccessMessage.set('A smart lock must be assigned before temporary room keys can be managed.');
      return;
    }

    this.selectedLockRoom.set(room);
    this.showLockAccessModal.set(true);
    this.roomKeyAccessForm = this.getEmptyRoomKeyAccessForm();
    this.reloadLockAccessData();
  }

  closeLockAccess(): void {
    this.showLockAccessModal.set(false);
    this.selectedLockRoom.set(null);
    this.roomAccessGrants.set([]);
    this.roomKeyAccessForm = this.getEmptyRoomKeyAccessForm();
    this.lockAccessMessage.set('');
    this.isLoadingLockAccess.set(false);
    this.isAssigningLockAccess.set(false);
    this.isRevokingLockAccess.set(false);
    this.allocatingGrantId.set(null);
  }

  reloadLockAccessData(): void {
    const roomId = this.selectedLockRoom()?._id;
    if (!roomId) {
      this.roomAccessGrants.set([]);
      return;
    }

    this.isLoadingLockAccess.set(true);
    this.lockAccessMessage.set('');
    this.hotelService.getSmartAccessGrants('staff', 'active').subscribe({
      next: (response: any) => {
        const grants = Array.isArray(response?.data) ? response.data : [];
        this.roomAccessGrants.set(
          grants.filter((grant: SmartAccessGrantRecord) => grant.room?._id === roomId)
        );
        if (response.status !== 'success') {
          this.lockAccessMessage.set(response.message || 'Unable to load temporary keys for this room.');
        }
        this.isLoadingLockAccess.set(false);
      },
      error: (error: any) => {
        console.error('Error loading room smart access grants:', error);
        this.roomAccessGrants.set([]);
        this.lockAccessMessage.set(error?.error?.message || 'Failed to load temporary keys for this room.');
        this.isLoadingLockAccess.set(false);
      }
    });
  }

  assignRoomKeyAccess(): void {
    const room = this.selectedLockRoom();
    if (!room?._id) {
      this.lockAccessMessage.set('Select a room before assigning a key.');
      return;
    }

    if (!this.roomKeyAccessForm.staffId || !this.roomKeyAccessForm.validFrom || !this.roomKeyAccessForm.validUntil) {
      this.lockAccessMessage.set('Select a staff member and access window before assigning a temporary key.');
      return;
    }

    const validFrom = new Date(this.roomKeyAccessForm.validFrom);
    const validUntil = new Date(this.roomKeyAccessForm.validUntil);
    if (Number.isNaN(validFrom.getTime()) || Number.isNaN(validUntil.getTime()) || validUntil <= validFrom) {
      this.lockAccessMessage.set('The temporary key expiry must be later than the start time.');
      return;
    }

    const overlappingGrant = this.roomAccessGrants().find((grant) =>
      grant.status === 'active'
      && grant.subjectStaff?._id === this.roomKeyAccessForm.staffId
      && this.doesGrantOverlapWindow(grant, validFrom, validUntil)
    );

    if (overlappingGrant) {
      this.lockAccessMessage.set(
        `This staff member already has an active key for this room during that time window (${this.formatDateTime(overlappingGrant.validFrom)} to ${this.formatDateTime(overlappingGrant.validUntil)}).`
      );
      return;
    }

    this.lockAccessMessage.set('');
    this.isAssigningLockAccess.set(true);
    this.hotelService.assignStaffSmartAccess({
      staffId: this.roomKeyAccessForm.staffId,
      roomId: room._id,
      validFrom: validFrom.toISOString(),
      validUntil: validUntil.toISOString(),
      timeZone: this.roomKeyAccessForm.timeZone || this.getCurrentTimeZoneLabel(),
      notes: this.roomKeyAccessForm.notes
    }).subscribe({
      next: (response: any) => {
        console.log('🔐 Staff smart access assignment response:', response);
        this.isAssigningLockAccess.set(false);
        if (response.status === 'success') {
          this.flashSuccess('Temporary smart key assigned successfully.');
          this.lockAccessMessage.set('');
          this.roomKeyAccessForm = this.getEmptyRoomKeyAccessForm();
          this.reloadLockAccessData();
          return;
        }

        this.lockAccessMessage.set(this.getRoomKeyAccessFailureMessage(response?.message));
      },
      error: (error: any) => {
        this.isAssigningLockAccess.set(false);
        const responseMessage = error?.error?.message || error?.message || 'Failed to assign temporary smart key.';
        if (!this.isExpectedRoomKeyConflict(responseMessage)) {
          console.error('Error assigning room smart key:', error);
          console.error('🔐 Staff smart access assignment failure payload:', error?.error || error);
        }
        this.lockAccessMessage.set(this.getRoomKeyAccessFailureMessage(responseMessage));
      }
    });
  }

  revokeRoomGrant(grantId?: string): void {
    if (!grantId) {
      return;
    }

    this.isRevokingLockAccess.set(true);
    this.hotelService.revokeSmartAccessGrant(grantId).subscribe({
      next: (response: any) => {
        this.isRevokingLockAccess.set(false);
        if (response.status === 'success') {
          this.flashSuccess('Temporary smart key revoked successfully.');
          this.reloadLockAccessData();
          return;
        }

        this.errorMessage.set(response.message || 'Failed to revoke temporary smart key.');
      },
      error: (error: any) => {
        this.isRevokingLockAccess.set(false);
        console.error('Error revoking room smart key:', error);
        this.errorMessage.set(error?.error?.message || 'Failed to revoke temporary smart key.');
      }
    });
  }

  refreshGrantStatus(grantId?: string): void {
    if (!grantId) {
      return;
    }

    this.refreshingGrantId.set(grantId);
    this.hotelService.refreshSmartAccessGrantStatus(grantId).subscribe({
      next: (response: any) => {
        this.refreshingGrantId.set(null);
        if (response?.status === 'success') {
          this.flashSuccess(response.message || 'Lock status refreshed.');
          this.reloadLockAccessData();
          return;
        }

        this.errorMessage.set(response?.message || 'Failed to refresh lock status.');
      },
      error: (error: any) => {
        this.refreshingGrantId.set(null);
        console.error('Error refreshing room grant status:', error);
        this.errorMessage.set(error?.error?.message || 'Failed to refresh lock status.');
      }
    });
  }

  allocateGrantPassword(grantId?: string): void {
    if (!grantId) {
      return;
    }

    this.allocatingGrantId.set(grantId);
    this.hotelService.allocateSmartAccessGrantPassword(grantId).subscribe({
      next: (response: any) => {
        this.allocatingGrantId.set(null);
        if (response?.status === 'success') {
          this.flashSuccess(response.message || 'Lock user slot linked successfully.');
          this.reloadLockAccessData();
          return;
        }

        this.errorMessage.set(response?.message || 'Failed to link this grant to a lock user slot.');
      },
      error: (error: any) => {
        this.allocatingGrantId.set(null);
        console.error('Error allocating room grant password slot:', error);
        this.errorMessage.set(error?.error?.message || 'Failed to link this grant to a lock user slot.');
      }
    });
  }

  syncSelectedRoomLockPasswords(): void {
    const roomId = this.selectedLockRoom()?._id;
    if (!roomId) {
      return;
    }

    this.isSyncingLockPasswords.set(true);
    this.hotelService.syncRoomLockPasswords(roomId).subscribe({
      next: (response: any) => {
        this.isSyncingLockPasswords.set(false);
        if (response?.status === 'success') {
          this.flashSuccess(response.message || 'Lock password sync requested.');
          this.reloadLockAccessData();
          return;
        }

        this.errorMessage.set(response?.message || 'Failed to sync lock passwords.');
      },
      error: (error: any) => {
        this.isSyncingLockPasswords.set(false);
        console.error('Error syncing room lock passwords:', error);
        this.errorMessage.set(error?.error?.message || 'Failed to sync lock passwords.');
      }
    });
  }

  formatLogTimestamp(value: any): string {
    if (!value) return 'Unknown time';
    const timestamp = Number(value);
    const parsed = Number.isFinite(timestamp) ? new Date(timestamp) : new Date(value);
    return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
  }

  formatLogValue(value: any): string {
    const val = String(value).toLowerCase();
    if (val === 'true') return 'On';
    if (val === 'false') return 'Off';
    return String(value);
  }

  getLogStatusClass(value: any): string {
    const val = String(value).toLowerCase();
    if (val === 'true') return 'bg-green-100 text-green-700';
    if (val === 'false') return 'bg-red-100 text-red-700';
    return 'bg-slate-100 text-slate-700';
  }

  getSmartLockLogTitle(log: DeviceLog): string {
    const raw = log.raw || {};
    const statusEntry = Array.isArray(raw?.status) ? raw.status[0] : raw?.status;
    const statusCode = String(statusEntry?.code || log.code || '').toLowerCase();
    const statusValue = String(statusEntry?.value || '').toLowerCase();

    if (statusCode === 'unlock_temporary') {
      return this.getSmartLockGrantForLog(log)?.subjectStaff?.name
        ? `Temporary key used by ${this.getSmartLockGrantForLog(log)?.subjectStaff?.name}`
        : 'Temporary key used';
    }
    if (statusCode === 'unlock_password') return 'Password unlock';
    if (statusCode === 'unlock_card') return 'Card unlock';
    if (statusCode === 'unlock_app') return 'App unlock';
    if (statusCode === 'unlock_key') return 'Mechanical key unlock';
    if (statusCode === 'doorbell') return 'Doorbell pressed';
    if (statusCode === 'alarm_lock' && statusValue === 'wrong_password') return 'Failed unlock attempt';
    if (statusCode === 'alarm_lock') return 'Lock alarm';
    return this.formatTaskLabel(statusCode || 'lock access');
  }

  getSmartLockLogDetail(log: DeviceLog): string {
    const raw = log.raw || {};
    const statusEntries = Array.isArray(raw?.status)
      ? raw.status
      : raw?.status
        ? [raw.status]
        : Array.isArray(raw?.dps)
          ? raw.dps
          : [];
    const statusEntry = statusEntries[0] || null;
    const statusCode = String(statusEntry?.code || log.code || '').toLowerCase();
    const statusValue = statusEntry?.value;
    const grant = this.getSmartLockGrantForLog(log);

    if (statusCode === 'unlock_temporary') {
      const details = [
        grant?.subjectStaff?.position ? `Assigned to ${grant.subjectStaff.position}` : null,
        grant?.subjectStaff?.department ? grant.subjectStaff.department : null,
        statusValue ? `Password ID ${statusValue}` : null
      ].filter(Boolean);
      return details.join(' · ') || 'Temporary smart key was used on the lock.';
    }

    if (statusCode === 'alarm_lock') {
      if (String(statusValue).toLowerCase() === 'wrong_password') {
        const latestGrant = this.getLatestSmartLockGrant();
        return latestGrant?.accessCode
          ? `Reason: Wrong password. The current active room key is ${latestGrant.accessCode}.`
          : 'Reason: Wrong password.';
      }
      return statusValue ? `Reason: ${this.formatTaskLabel(String(statusValue))}` : 'The lock reported an alert event.';
    }

    if (statusCode === 'doorbell') {
      return 'Someone pressed the smart lock doorbell button.';
    }

    const parts = [
      raw?.unlock_name || raw?.unlockName || null,
      raw?.nick_name || raw?.user_name || raw?.userName || null,
      statusValue != null ? `Value ${statusValue}` : null
    ].filter(Boolean);
    return parts.join(' · ') || this.formatLogValue(log.value);
  }

  getSmartLockGrantForLog(log: DeviceLog): SmartAccessGrantRecord | null {
    const raw = log.raw || {};
    const statusEntry = Array.isArray(raw?.status) ? raw.status[0] : raw?.status;
    const statusCode = String(statusEntry?.code || log.code || '').toLowerCase();
    const statusValue = statusEntry?.value;
    if (statusCode !== 'unlock_temporary' || statusValue == null) {
      return null;
    }

    const lookupValue = String(statusValue);
    return this.smartLockLogGrants().find((grant) =>
      String(grant.metadata?.tuyaPasswordId || '') === lookupValue
    ) || null;
  }

  getLatestSmartLockGrant(): SmartAccessGrantRecord | null {
    const grants = [...this.smartLockLogGrants()].sort((left, right) =>
      new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime()
    );
    return grants[0] || null;
  }

  getSmartLockLogsInsight(): string {
    if (this.roomDeviceLogs().length === 0) {
      return 'Tuya has not returned any smart lock activity for this time window.';
    }

    const codes = this.roomDeviceLogs().map((log) => String(log.code || '').toLowerCase());
    const hasSuccessfulUnlock = codes.some((code) => code.startsWith('unlock_'));
    const hasOnlyAlerts = codes.every((code) => code === 'alarm_lock' || code === 'doorbell');

    if (hasSuccessfulUnlock) {
      return 'Tuya returned unlock activity for this lock. Successful events appear below when the lock reports them.';
    }

    if (hasOnlyAlerts) {
      return 'The cloud activity feed is only returning alarm and doorbell events for this lock right now. Successful unlock history is not present in the current response.';
    }

    return 'The cloud activity feed returned partial smart lock activity. Some events may not include the person or unlock method.';
  }

  isDoorActivityDevice(device: RoomDeviceReference): boolean {
    const deviceType = String(this.toDevice(device)?.deviceType || '').toLowerCase();
    return deviceType === 'door_sensor' || deviceType === 'motion_sensor';
  }

  getDoorOccupancySessions(): Array<{ enterTime: number | null; exitTime: number | null }> {
    const logs = [...this.roomDeviceLogs()]
      .filter((log: any) => log?.code === 'doorcontact_state')
      .sort((a: any, b: any) => Number(a?.event_time || 0) - Number(b?.event_time || 0));

    const sessions: Array<{ enterTime: number | null; exitTime: number | null }> = [];

    for (let index = 0; index < logs.length; index += 1) {
      const log = logs[index];
      const eventTime = Number(log?.event_time);
      if (!Number.isFinite(eventTime)) {
        continue;
      }

      if (String(log?.value) === 'false') {
        let nextOpen: number | null = null;

        for (let nextIndex = index + 1; nextIndex < logs.length; nextIndex += 1) {
          const nextLog = logs[nextIndex];
          const nextEventTime = Number(nextLog?.event_time);
          if (!Number.isFinite(nextEventTime)) {
            continue;
          }

          if (String(nextLog?.value) === 'true') {
            nextOpen = nextEventTime;
            break;
          }
        }

        sessions.push({
          enterTime: eventTime,
          exitTime: nextOpen
        });
      }
    }

    return sessions.sort((a, b) => Number(b.enterTime || b.exitTime || 0) - Number(a.enterTime || a.exitTime || 0));
  }

  getPaginatedDoorOccupancySessions(): Array<{ enterTime: number | null; exitTime: number | null }> {
    const periods = this.getDoorOccupancySessions();
    const start = (this.logsPage() - 1) * this.logPageSize;
    return periods.slice(start, start + this.logPageSize);
  }

  getPaginatedRawLogs(): DeviceLog[] {
    const logs = [...this.roomDeviceLogs()].sort(
      (a: any, b: any) => Number(b?.event_time || b?.time || b?.timestamp || 0) - Number(a?.event_time || a?.time || a?.timestamp || 0)
    );
    const start = (this.logsPage() - 1) * this.logPageSize;
    return logs.slice(start, start + this.logPageSize);
  }

  getVisibleLogTotal(): number {
    return this.isDoorActivityDevice(this.selectedLogDevice())
      ? this.getDoorOccupancySessions().length
      : this.roomDeviceLogs().length;
  }

  getLogsPageCount(): number {
    return Math.max(1, Math.ceil(this.getVisibleLogTotal() / this.logPageSize));
  }

  previousLogsPage(): void {
    this.logsPage.set(Math.max(1, this.logsPage() - 1));
  }

  nextLogsPage(): void {
    this.logsPage.set(Math.min(this.getLogsPageCount(), this.logsPage() + 1));
  }

  getDoorOccupancyDurationLabel(enterTime: number | null, exitTime: number | null): string {
    if (!enterTime || !exitTime) {
      return exitTime ? 'Missing prior close event' : 'Stayed inside until next door event is unknown';
    }

    const durationMinutes = Math.max(0, Math.round((exitTime - enterTime) / 60000));
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;

    if (hours > 0 && minutes > 0) {
      return `Stayed inside about ${hours}h ${minutes}m`;
    }
    if (hours > 0) {
      return `Stayed inside about ${hours}h`;
    }
    return `Stayed inside about ${minutes}m`;
  }

  getDeviceTypeLabel(deviceType: string): string {
    const normalized = String(deviceType || '').toLowerCase();
    const labels: Record<string, string> = {
      smart_lock: 'Smart Lock',
      door_sensor: 'Door Sensor',
      motion_sensor: 'Motion Sensor',
      thermostat: 'Thermostat',
      camera: 'Camera',
      light: 'Light',
      speaker: 'Speaker'
    };
    return labels[normalized] || deviceType || 'Device';
  }

  getDeviceDisplayName(device: any): string {
    return device?.name
      || device?.metadata?.productName
      || device?.metadata?.product_name
      || device?.metadata?.customName
      || device?.description
      || device?.deviceId
      || 'Device';
  }

  formatDateTime(value?: string): string {
    if (!value) return 'N/A';
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
  }

  formatDateTimeWithTimeZone(value?: string, timeZone?: string | null): string {
    if (!value) return 'N/A';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return `${parsed.toLocaleString()} (${timeZone || this.getCurrentTimeZoneLabel()})`;
  }

  getCurrentTimeZoneLabel(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
  }

  shouldShowGrantAllocation(grant: SmartAccessGrantRecord): boolean {
    const identity = grant.metadata?.tuyaIdentity;
    return Boolean(identity?.tuyaUserId && identity?.pendingPasswordId && !identity?.unlockSn);
  }

  doesGrantOverlapWindow(grant: SmartAccessGrantRecord, validFrom: Date, validUntil: Date): boolean {
    const grantFrom = grant.validFrom ? new Date(grant.validFrom) : null;
    const grantUntil = grant.validUntil ? new Date(grant.validUntil) : null;

    if (!grantFrom || !grantUntil || Number.isNaN(grantFrom.getTime()) || Number.isNaN(grantUntil.getTime())) {
      return false;
    }

    return grantFrom < validUntil && grantUntil > validFrom;
  }

  isExpectedRoomKeyConflict(message?: string | null): boolean {
    const normalized = String(message || '').toLowerCase();
    return normalized.includes('overlapping offline passwords')
      || (normalized.includes('offline password') && normalized.includes('limit'))
      || normalized.includes('already has an active key');
  }

  getRoomKeyAccessFailureMessage(message?: string | null): string {
    const normalized = String(message || '').toLowerCase();
    if (
      normalized.includes('overlapping offline passwords')
      || (normalized.includes('offline password') && normalized.includes('limit'))
    ) {
      return 'This lock is already at its offline password limit for the selected time window. Revoke one of the active keys or shorten the requested window, then try again.';
    }

    if (normalized.includes('already has an active key')) {
      return String(message);
    }

    return String(message || 'Failed to assign temporary smart key.');
  }

  loadRoomTasks(): void {
    this.taskPage = 1;
    this.hotelService.getRoomTasks(1, 100, this.selectedTaskStatus() || undefined, this.selectedTaskType() || undefined).subscribe({
      next: (response: any) => {
        this.roomTasks.set(response.status === 'success' && Array.isArray(response.data) ? response.data : []);
        this.updatePaginatedRoomTasks();
      },
      error: (error: any) => {
        console.error('Error loading room tasks:', error);
        this.roomTasks.set([]);
        this.updatePaginatedRoomTasks();
      }
    });
  }

  countTasksByStatus(status: RoomTask['status']): number {
    return this.roomTasks().filter((task) => task.status === status).length;
  }

  countTasksByType(taskType: RoomTask['taskType']): number {
    return this.roomTasks().filter((task) => task.taskType === taskType).length;
  }

  updatePaginatedRooms(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.paginatedRooms.set(this.filteredRooms().slice(start, end));
  }

  updatePaginatedRoomTasks(): void {
    const start = (this.taskPage - 1) * this.taskItemsPerPage;
    const end = start + this.taskItemsPerPage;
    this.paginatedRoomTasks.set(this.roomTasks().slice(start, end));
  }

  updatePaginatedHotelKeys(): void {
    const start = (this.hotelKeysPage - 1) * this.hotelKeysItemsPerPage;
    const end = start + this.hotelKeysItemsPerPage;
    this.paginatedHotelAccessGrants.set(this.hotelAccessGrants().slice(start, end));
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredRooms().length / this.itemsPerPage));
  }

  totalTaskPages(): number {
    return Math.max(1, Math.ceil(this.roomTasks().length / this.taskItemsPerPage));
  }

  totalHotelKeysPages(): number {
    return Math.max(1, Math.ceil(this.hotelAccessGrants().length / this.hotelKeysItemsPerPage));
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage = page;
    this.updatePaginatedRooms();
  }

  taskCurrentPage(): number {
    return this.taskPage;
  }

  goToTaskPage(page: number): void {
    if (page < 1 || page > this.totalTaskPages()) return;
    this.taskPage = page;
    this.updatePaginatedRoomTasks();
  }

  hotelKeysCurrentPage(): number {
    return this.hotelKeysPage;
  }

  goToHotelKeysPage(page: number): void {
    if (page < 1 || page > this.totalHotelKeysPages()) return;
    this.hotelKeysPage = page;
    this.updatePaginatedHotelKeys();
  }

  pageStartIndex(): number {
    return (this.currentPage - 1) * this.itemsPerPage;
  }

  pageEndIndex(): number {
    return Math.min(this.pageStartIndex() + this.itemsPerPage, this.filteredRooms().length);
  }

  roomPageStartLabel(): number {
    return this.filteredRooms().length === 0 ? 0 : this.pageStartIndex() + 1;
  }

  roomPageEndLabel(): number {
    return this.filteredRooms().length === 0 ? 0 : this.pageEndIndex();
  }

  taskPageStartLabel(): number {
    return this.roomTasks().length === 0 ? 0 : ((this.taskPage - 1) * this.taskItemsPerPage) + 1;
  }

  taskPageEndLabel(): number {
    if (this.roomTasks().length === 0) {
      return 0;
    }
    return Math.min(this.taskPage * this.taskItemsPerPage, this.roomTasks().length);
  }

  formatUnixSeconds(value?: number | null, timeZone?: string | null): string {
    if (!value) return 'N/A';
    return this.formatDateTimeWithTimeZone(new Date(value * 1000).toISOString(), timeZone);
  }

  getTuyaPasswordPhaseLabel(phase?: number | null): string {
    if (phase === 2) return 'Active on lock';
    if (phase === 1) return 'Pending';
    if (phase === 3) return 'Expired';
    if (phase === 4) return 'Deleted';
    return phase == null ? 'Unknown' : `Phase ${phase}`;
  }

  hotelKeysPageStartLabel(): number {
    return this.hotelAccessGrants().length === 0 ? 0 : ((this.hotelKeysPage - 1) * this.hotelKeysItemsPerPage) + 1;
  }

  hotelKeysPageEndLabel(): number {
    if (this.hotelAccessGrants().length === 0) {
      return 0;
    }
    return Math.min(this.hotelKeysPage * this.hotelKeysItemsPerPage, this.hotelAccessGrants().length);
  }

  private isDeviceReference(device: RoomDeviceReference): device is Device {
    return !!device && typeof device !== 'string' && typeof device.status === 'boolean';
  }

  private getSmartLockDevice(room: Room | null | undefined): Device | null {
    return this.toDevice(room?.smartLockDevice);
  }

  private getDoorSensorDevice(room: Room | null | undefined): Device | null {
    return this.toDevice(room?.doorSensorDevice);
  }

  private toDevice(device: RoomDeviceReference): Device | null {
    return this.isDeviceReference(device) ? device : null;
  }

  openAddRoomModal() {
    this.isEditing.set(false);
    this.newRoom = this.getEmptyRoom();
    this.showRoomModal.set(true);
  }

  openTaskModal() {
    this.newTask = this.getEmptyTask();
    this.showTaskModal.set(true);
  }

  closeTaskModal() {
    this.showTaskModal.set(false);
    this.newTask = this.getEmptyTask();
  }

  saveTask(): void {
    if (!this.newTask.roomId || !this.newTask.taskType || !this.newTask.scheduledDate) {
      this.errorMessage.set('Please complete the room task form.');
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    this.hotelService.createRoomTask({
      roomId: this.newTask.roomId,
      taskType: this.newTask.taskType,
      title: this.newTask.title,
      description: this.newTask.description,
      priority: this.newTask.priority,
      scheduledDate: this.newTask.scheduledDate,
      dueAt: this.newTask.scheduledDate,
      assignedStaff: this.newTask.assignedStaffId || undefined,
      assignedBy: currentUser?._id,
      assignedByName: currentUser?.name || currentUser?.email || 'hotel-admin'
    }).subscribe({
      next: (response: any) => {
        if (response.status === 'success') {
          this.flashSuccess('Room task created successfully.');
          this.closeTaskModal();
          this.loadRoomTasks();
          this.loadRooms();
          return;
        }
        this.errorMessage.set('Failed to create room task.');
      },
      error: (error: any) => {
        this.errorMessage.set(error.error?.message || 'Failed to create room task.');
      }
    });
  }

  assignTask(task: RoomTask, assignedStaffId: string): void {
    const currentUser = this.authService.getCurrentUser();
    this.hotelService.assignRoomTask(
      task._id || '',
      assignedStaffId || undefined,
      currentUser?._id,
      currentUser?.name || currentUser?.email || 'hotel-admin'
    ).subscribe({
      next: () => {
        this.loadRoomTasks();
      },
      error: (error: any) => {
        this.errorMessage.set(error.error?.message || 'Failed to update task assignment.');
      }
    });
  }

  markTaskStatus(task: RoomTask, status: RoomTask['status']): void {
    this.hotelService.updateRoomTaskStatus(task._id || '', status).subscribe({
      next: () => {
        this.loadRoomTasks();
        this.loadRooms();
      },
      error: (error: any) => {
        this.errorMessage.set(error.error?.message || 'Failed to update task status.');
      }
    });
  }

  assignedStaffId(task: RoomTask): string {
    if (!task.assignedStaff) return '';
    return typeof task.assignedStaff === 'string' ? task.assignedStaff : task.assignedStaff._id || '';
  }

  staffOptionsForTask(task: RoomTask): StaffOption[] {
    return this.staffOptionsForTaskType(task.taskType);
  }

  staffOptionsForTaskType(taskType: RoomTask['taskType']): StaffOption[] {
    return this.staffOptions().filter((staff) => {
      if (!staff) return false;
      if (taskType === 'maintenance') {
        return ['maintenance', 'manager'].includes(staff.position || '') || ['maintenance', 'admin'].includes(staff.department || '');
      }

      if (taskType === 'room-service-delivery') {
        return ['waiter', 'chef', 'bellboy', 'manager'].includes(staff.position || '') ||
          ['restaurant', 'kitchen'].includes(staff.department || '');
      }

      if (taskType === 'hotel-service-request') {
        return ['receptionist', 'bellboy', 'manager'].includes(staff.position || '') ||
          ['front-office', 'admin'].includes(staff.department || '');
      }

      return ['housekeeping', 'housekeeper', 'manager'].includes(staff.position || '') ||
        ['housekeeping', 'admin'].includes(staff.department || '');
    });
  }

  formatTaskLabel(value: string): string {
    return value.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
  }

  formatDate(value?: string): string {
    if (!value) return 'N/A';
    return new Date(value).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  editRoom(room: Room) {
    this.isEditing.set(true);
    this.newRoom = { ...room };
    // Ensure images array is properly initialized for editing
    if (!this.newRoom.images) {
      this.newRoom.images = [];
    }
    // Create a new array to avoid mutating the original room's images
    this.newRoom.images = [...this.newRoom.images];
    this.showRoomModal.set(true);
  }

  closeRoomModal() {
    this.showRoomModal.set(false);
    this.newRoom = this.getEmptyRoom();
    this.isEditing.set(false);
  }

  saveRoom() {
    if (!this.newRoom.roomNumber || !this.newRoom.floor || !this.newRoom.capacity) {
      this.errorMessage.set('Please fill in all required fields');
      setTimeout(() => this.errorMessage.set(''), 3000);
      return;
    }

    if (this.isEditing() && this.newRoom._id) {
      // Update existing room via API
      this.isLoading.set(true);
      this.hotelService.updateRoom(this.newRoom._id, this.newRoom).subscribe({
        next: (response: any) => {
          this.isLoading.set(false);
          if (response.status === 'success') {
            this.successMessage.set('Room updated successfully!');
            this.loadRooms();
          } else {
            this.errorMessage.set('Failed to update room');
          }
          this.closeRoomModal();
          setTimeout(() => {
            this.successMessage.set('');
            this.errorMessage.set('');
          }, 3000);
        },
        error: (error: any) => {
          this.isLoading.set(false);
          this.errorMessage.set(error.error?.message || 'Failed to update room');
          console.error('Error updating room:', error);
        }
      });
    } else {
      // Create new room via API
      this.isLoading.set(true);
      this.hotelService.createRoom(this.newRoom).subscribe({
        next: (response: any) => {
          this.isLoading.set(false);
          if (response.status === 'success' && response.data) {
            this.successMessage.set('Room created successfully!');
            this.loadRooms();
          } else {
            this.errorMessage.set('Failed to create room');
          }
          this.closeRoomModal();
          setTimeout(() => {
            this.successMessage.set('');
            this.errorMessage.set('');
          }, 3000);
        },
        error: (error: any) => {
          this.isLoading.set(false);
          this.errorMessage.set(error.error?.message || 'Failed to create room');
          console.error('Error creating room:', error);
        }
      });
    }
  }

  deleteRoom(roomId?: string) {
    if (!roomId) return;

    if (confirm('Are you sure you want to delete this room?')) {
      this.isLoading.set(true);
      this.hotelService.deleteRoom(roomId).subscribe({
        next: (response: any) => {
          this.isLoading.set(false);
          if (response.status === 'success') {
            this.successMessage.set('Room deleted successfully!');
            this.loadRooms();
            setTimeout(() => this.successMessage.set(''), 3000);
          } else {
            this.errorMessage.set('Failed to delete room');
          }
        },
        error: (error: any) => {
          this.isLoading.set(false);
          this.errorMessage.set(error.error?.message || 'Failed to delete room');
          console.error('Error deleting room:', error);
        }
      });
    }
  }

  // IMAGE UPLOAD METHODS
  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files: File[] = Array.from(input.files || []);

    if (!files.length) return;

    // Validate files
    const maxSize = 10 * 1024 * 1024; // 10MB
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    for (const file of files) {
      if (file.size > maxSize) {
        this.errorMessage.set(`File "${file.name}" is too large. Max size is 10MB.`);
        return;
      }

      if (!validTypes.includes(file.type)) {
        this.errorMessage.set(`File "${file.name}" is not a valid image format.`);
        return;
      }
    }

    this.isUploadingImages.set(true);

    // Generate upload path
    const uploadPath = `rooms/${this.hotelId}/${this.newRoom.roomNumber || 'new'}`;

    // Use ImageUploadService to upload multiple images
    this.imageUploadService.uploadMultipleImages(files, uploadPath).subscribe({
      next: (imageUrls: string[]) => {
        if (!imageUrls.length) {
          this.errorMessage.set('Upload failed: No image URLs returned');
          this.isUploadingImages.set(false);
          return;
        }

        // Initialize images array if not exists
        if (!this.newRoom.images) {
          this.newRoom.images = [];
        }

        // Add new images to existing ones
        this.newRoom.images = [...this.newRoom.images, ...imageUrls];

        this.isUploadingImages.set(false);
        this.successMessage.set(`✅ ${imageUrls.length} image(s) uploaded successfully`);

        console.log(`✅ Room images uploaded: ${imageUrls.length} total`);

        setTimeout(() => this.successMessage.set(''), 3000);
      },
      error: (error: any) => {
        this.isUploadingImages.set(false);
        const errorMsg = error?.message || 'Unknown error';
        this.errorMessage.set(`Upload failed: ${errorMsg}`);
        console.error('❌ Image upload error:', error);
      }
    });

    // Clear input
    input.value = '';
  }

  removeImage(image: string): void {
    if (this.newRoom.images) {
      this.newRoom.images = this.newRoom.images.filter(img => img !== image);
      console.log('🗑️ Room image removed');
    }
  }

  onDropImages(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const files = event.dataTransfer?.files;
    if (files) {
      // Create a synthetic event
      const syntheticEvent = {
        target: {
          files: files
        }
      } as any;
      this.onImageSelected(syntheticEvent);
    }
  }

  private getEmptyRoom(): Room {
    return {
      roomNumber: '',
      roomType: 'single',
      floor: 1,
      capacity: 1,
      pricePerNight: 0,
      status: 'available'
    };
  }

  private getEmptyTask() {
    return {
      roomId: '',
      taskType: 'checkout-cleaning' as RoomTask['taskType'],
      title: '',
      description: '',
      priority: 'medium' as RoomTask['priority'],
      scheduledDate: new Date().toISOString().slice(0, 10),
      assignedStaffId: ''
    };
  }

  private getEmptyRoomKeyAccessForm(): RoomKeyAccessForm {
    const now = new Date();
    const inEightHours = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    return {
      staffId: '',
      validFrom: this.toDateTimeLocalValue(now),
      validUntil: this.toDateTimeLocalValue(inEightHours),
      timeZone: this.getCurrentTimeZoneLabel(),
      notes: ''
    };
  }

  private flashSuccess(message: string): void {
    this.successMessage.set(message);
    setTimeout(() => this.successMessage.set(''), 3000);
  }

  private mapRoomWithBookingStatus(room: Room, bookings: any[], assignment?: any): Room {
    const activeBooking = bookings.find((booking) =>
      (booking.room?._id === room._id || booking.room === room._id) &&
      ['pending', 'confirmed', 'checked-in'].includes(booking.status)
    );

    let displayStatus: Room['displayStatus'] = room.status;

    if (room.status !== 'maintenance' && room.status !== 'cleaning') {
      if (activeBooking?.status === 'checked-in') {
        displayStatus = 'occupied';
      } else if (activeBooking?.status === 'confirmed' || activeBooking?.status === 'pending') {
        displayStatus = 'reserved';
      } else if (room.status === 'occupied' || room.status === 'reserved') {
        displayStatus = 'available';
      }
    }

    const result = {
      ...room,
      displayStatus
    };

    if (assignment) {
      const roomData = assignment.room || {};
      const assignedDevices = Array.isArray(assignment.devices) ? assignment.devices.map((device: any) => this.normalizeAssignedDevice(device)) : [];
      result.accessMode = roomData.accessMode || 'none';
      result.contactlessReady = roomData.contactlessReady === true;
      result.monitoringEnabled = roomData.monitoringEnabled === true;
      result.assignedDevices = assignedDevices;
      result.smartLockDevice = this.normalizeRoomDeviceReference(roomData.smartLockDevice, assignedDevices, 'smart_lock');
      result.doorSensorDevice = this.normalizeRoomDeviceReference(roomData.doorSensorDevice, assignedDevices, 'door_sensor');
    }

    return result;
  }

  private normalizeAssignedDevice(device: any): Device {
    return {
      _id: device?._id || '',
      deviceId: device?.deviceId || device?.name || 'Unknown',
      deviceType: device?.deviceType || 'door_sensor',
      status: this.statusIsOnline(device?.status),
      battery: typeof device?.battery === 'number' ? device.battery : undefined,
      tuyaDeviceId: device?.tuyaDeviceId,
      room: device?.room,
      roomNumber: device?.roomNumber
    };
  }

  private normalizeRoomDeviceReference(
    reference: any,
    assignedDevices: Device[],
    expectedType: Device['deviceType']
  ): Device | string | null {
    if (!reference) {
      return assignedDevices.find((device) => device.deviceType === expectedType) || null;
    }

    if (typeof reference === 'string') {
      return assignedDevices.find((device) => device._id === reference || device.deviceId === reference) || reference;
    }

    const normalized = this.normalizeAssignedDevice({
      ...reference,
      deviceType: reference?.deviceType || expectedType
    });
    return assignedDevices.find((device) => device._id === normalized._id || device.deviceId === normalized.deviceId) || normalized;
  }

  private statusIsOnline(status: string | boolean | undefined): boolean {
    if (typeof status === 'boolean') {
      return status;
    }
    if (typeof status === 'string') {
      return ['true', 'online', 'active', 'connected'].includes(status.toLowerCase());
    }
    return false;
  }

  private toDateTimeLocalValue(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    const hours = String(value.getHours()).padStart(2, '0');
    const minutes = String(value.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }
}
