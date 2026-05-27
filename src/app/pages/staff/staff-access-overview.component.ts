import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { HotelService, SmartAccessGrantRecord } from '../../services/hotel.service';
import { SmartLockBellRealtimeEvent, SmartLockBellRealtimeService } from '../../services/smart-lock-bell-realtime.service';

@Component({
  selector: 'app-staff-access-overview',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-8 space-y-6">
      <div>
        <h1 class="text-3xl font-bold text-slate-900">Access & Keys</h1>
        <p class="mt-1 text-slate-600">Review your assigned modules, permitted areas, and any active smart-lock room keys.</p>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="rounded-2xl bg-white p-6 shadow-sm">
          <h2 class="text-lg font-bold text-slate-900">Modules</h2>
          <div class="mt-4 flex flex-wrap gap-2">
            @for (module of user()?.allowedModules || []; track module) {
              <span class="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{{ formatLabel(module) }}</span>
            }
          </div>
        </div>
        <div class="rounded-2xl bg-white p-6 shadow-sm">
          <h2 class="text-lg font-bold text-slate-900">Areas</h2>
          <div class="mt-4 flex flex-wrap gap-2">
            @for (area of user()?.allowedAreas || []; track area) {
              <span class="rounded-full bg-sky-50 px-3 py-1 text-sm text-sky-700">{{ formatLabel(area) }}</span>
            }
          </div>
        </div>
      </div>

      <div class="rounded-2xl bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-lg font-bold text-slate-900">My Electronic Keys</h2>
            <p class="mt-1 text-sm text-slate-600">Temporary smart-lock access currently assigned to your staff account.</p>
          </div>
          <button
            (click)="loadMyKeys()"
            class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Refresh
          </button>
        </div>

        @if (isLoadingKeys()) {
          <div class="mt-5 text-sm text-slate-500">Loading your key access...</div>
        } @else if (keyError()) {
          <div class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {{ keyError() }}
          </div>
        } @else if (myKeyGrants().length === 0) {
          <div class="mt-5 rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
            No active smart-lock keys are assigned to your account right now.
          </div>
        } @else {
          <div class="mt-5 space-y-3">
            @if (remoteUnlockMessage()) {
              <div class="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                {{ remoteUnlockMessage() }}
              </div>
            }
            @for (grant of myKeyGrants(); track grant._id) {
              <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p class="font-semibold text-slate-900">Room {{ grant.room?.roomNumber || 'N/A' }}</p>
                <p class="mt-1 text-sm text-slate-600">Lock {{ grant.device?.deviceId || 'N/A' }}</p>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
                    [class]="getGrantReadinessBadgeClass(grant)"
                  >
                    {{ getGrantReadinessLabel(grant) }}
                  </span>
                  @if (grant.metadata?.tuyaPasswordStatusAttempts) {
                    <span class="text-xs text-slate-500">
                      Checked {{ grant.metadata?.tuyaPasswordStatusAttempts }} time{{ grant.metadata?.tuyaPasswordStatusAttempts === 1 ? '' : 's' }}
                    </span>
                  }
                </div>
                <p class="mt-2 text-sm text-slate-700">
                  Code:
                  <span class="rounded bg-white px-2 py-1 font-mono text-slate-900 shadow-sm">{{ grant.accessCode || 'Issued' }}</span>
                </p>
                <p class="mt-2 text-xs text-slate-500">
                  {{ formatDateTimeWithTimeZone(grant.validFrom) }} to {{ formatDateTimeWithTimeZone(grant.validUntil) }}
                </p>
                <div class="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    (click)="remoteUnlockGrant(grant)"
                    [disabled]="remoteUnlockingGrantId() === grant._id || getGrantDoorbellCount(grant) < 1"
                    class="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {{ remoteUnlockingGrantId() === grant._id ? 'Unlocking...' : 'Remote Unlock' }}
                  </button>
                  <div class="text-xs text-slate-500">
                    <p>Ask the visitor to ring the bell first. Remote unlock stays available only briefly after a fresh bell ring.</p>
                    <p class="mt-1">Bell count: {{ getGrantDoorbellCount(grant) }}/1</p>
                  </div>
                </div>
                @if (grant.metadata?.notes) {
                  <p class="mt-2 text-xs text-slate-500">{{ grant.metadata?.notes }}</p>
                }
              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class StaffAccessOverviewComponent implements OnInit, OnDestroy {
  myKeyGrants = signal<SmartAccessGrantRecord[]>([]);
  isLoadingKeys = signal(false);
  keyError = signal('');
  remoteUnlockingGrantId = signal<string | null>(null);
  remoteUnlockMessage = signal('');
  bellCounts = signal<Record<string, number>>({});
  private bellSubscriptions = new Map<string, () => void>();

  constructor(
    private authService: AuthService,
    private router: Router,
    private hotelService: HotelService,
    private smartLockBellRealtimeService: SmartLockBellRealtimeService
  ) {
    if (!this.authService.isStaff()) {
      this.router.navigateByUrl('/staff-login');
    }
  }

  ngOnInit(): void {
    this.loadMyKeys();
  }

  ngOnDestroy(): void {
    this.clearBellSubscriptions();
  }

  user() {
    return this.authService.currentUser();
  }

  loadMyKeys(): void {
    const currentUser = this.user();
    const currentStaffId = currentUser?._id?.toString?.();
    const currentEmail = currentUser?.email?.toLowerCase?.();

    this.isLoadingKeys.set(true);
    this.keyError.set('');
    this.remoteUnlockMessage.set('');
    this.clearBellSubscriptions();
    this.bellCounts.set({});
    this.hotelService.getSmartAccessGrants('staff', 'active').subscribe({
      next: (response: any) => {
        const grants = Array.isArray(response?.data) ? response.data : [];
        const filteredGrants = grants.filter((grant: SmartAccessGrantRecord) => {
          const grantStaffId = grant.subjectStaff?._id?.toString?.();
          const grantEmail = grant.subjectStaff?.email?.toLowerCase?.();
          return (currentStaffId && grantStaffId === currentStaffId) || (!!currentEmail && grantEmail === currentEmail);
        });
        this.myKeyGrants.set(filteredGrants);
        if (filteredGrants.length > 0) {
          this.syncBellSubscriptions(filteredGrants);
        }
        if (response?.status !== 'success') {
          this.keyError.set(response?.message || 'Unable to load your electronic keys.');
        }
        this.isLoadingKeys.set(false);
      },
      error: (error: any) => {
        console.error('Error loading staff smart keys:', error);
        this.myKeyGrants.set([]);
        this.clearBellSubscriptions();
        this.bellCounts.set({});
        this.keyError.set(error?.error?.message || 'Unable to load your electronic keys.');
        this.isLoadingKeys.set(false);
      }
    });
  }

  formatLabel(value: string): string {
    return value.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
  }

  formatDateTime(value?: string | null): string {
    if (!value) return 'Not recorded';
    return new Date(value).toLocaleString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatDateTimeWithTimeZone(value?: string | null): string {
    if (!value) return 'Not recorded';
    return `${this.formatDateTime(value)} (${this.getCurrentTimeZoneLabel()})`;
  }

  getCurrentTimeZoneLabel(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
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

  getGrantDoorbellCount(grant: SmartAccessGrantRecord): number {
    const deviceId = this.getGrantDeviceId(grant);
    if (!deviceId) return 0;
    return this.bellCounts()[deviceId] || 0;
  }

  remoteUnlockGrant(grant: SmartAccessGrantRecord): void {
    const deviceId = this.getGrantDeviceId(grant);
    if (!deviceId) {
      this.remoteUnlockMessage.set('This smart key is missing a lock device identifier.');
      return;
    }
    if (this.getGrantDoorbellCount(grant) < 1) {
      this.remoteUnlockMessage.set('Ask the visitor to ring the bell before using remote unlock.');
      return;
    }

    this.remoteUnlockingGrantId.set(grant._id || null);
    this.remoteUnlockMessage.set('');
    this.hotelService.remoteUnlockDevice(deviceId).subscribe({
      next: (response: any) => {
        this.remoteUnlockingGrantId.set(null);
        this.remoteUnlockMessage.set(
          response?.status === 'success'
            ? (response?.message || 'Remote unlock sent successfully.')
            : (response?.message || 'Failed to remotely unlock this room.')
        );
      },
      error: (error: any) => {
        this.remoteUnlockingGrantId.set(null);
        this.remoteUnlockMessage.set(error?.error?.message || 'Failed to remotely unlock this room.');
      }
    });
  }

  private getGrantDeviceId(grant: SmartAccessGrantRecord): string | null {
    return grant.device?.tuyaDeviceId || grant.device?.deviceId || null;
  }

  private syncBellSubscriptions(grants: SmartAccessGrantRecord[]): void {
    const uniqueDeviceIds = new Set(
      grants
        .map((grant) => this.getGrantDeviceId(grant))
        .filter((deviceId): deviceId is string => !!deviceId)
    );

    Array.from(this.bellSubscriptions.keys()).forEach((deviceId) => {
      if (!uniqueDeviceIds.has(deviceId)) {
        this.bellSubscriptions.get(deviceId)?.();
        this.bellSubscriptions.delete(deviceId);
        this.bellCounts.update((current) => {
          const next = { ...current };
          delete next[deviceId];
          return next;
        });
      }
    });

    uniqueDeviceIds.forEach((deviceId) => {
      if (this.bellSubscriptions.has(deviceId)) {
        return;
      }

      const disconnect = this.smartLockBellRealtimeService.subscribe(
        deviceId,
        (event: SmartLockBellRealtimeEvent) => {
          this.bellCounts.update((current) => ({
            ...current,
            [deviceId]: Number(event?.bellCount || 0)
          }));
        }
      );

      this.bellSubscriptions.set(deviceId, disconnect);
    });
  }

  private clearBellSubscriptions(): void {
    this.bellSubscriptions.forEach((disconnect) => disconnect());
    this.bellSubscriptions.clear();
  }
}
