import { Component, EventEmitter, Input, OnInit, Output, signal, inject, DestroyRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotelService } from '../../../services/hotel.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval, switchMap, filter, takeWhile, tap, finalize } from 'rxjs';
import { DiditSdk } from '@didit-protocol/sdk-web';

type VerificationStep = 1 | 2 | 3 | 4;
type VerificationCheckState = 'pending' | 'passed' | 'manual-review';

export interface IdentityVerification {
  bookingReference: string;
  idType: 'passport';
  idNumber: string;
  passportImage?: string;
  passportImageName?: string;
  selfieVideo?: string;
  selfieVideoName?: string;
  selfieWithIdImage?: string;
  selfieWithIdImageName?: string;
  fullName: string;
  extractedName?: string;
  dateOfBirth?: string;
  extractedDob?: string;
  status?: string;
  verified: boolean;
  verifiedAt?: Date;
  usedMobileQr?: boolean;
  qrCodeValue?: string;
  fallbackRequired?: boolean;
  manualReviewReason?: string;
  ocr?: {
    status: VerificationCheckState;
    extractedName: string;
    extractedDob: string;
  };
  faceMatch?: {
    status: VerificationCheckState;
    score: number;
  };
  liveness?: {
    status: VerificationCheckState;
    score: number;
  };
}

@Component({
  selector: 'app-identity-verification',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/70 p-0 sm:items-center sm:p-4">
      <div class="h-[100dvh] w-full overflow-y-auto bg-white shadow-2xl sm:max-h-[92vh] sm:max-w-5xl sm:rounded-[32px]">
        <div class="grid lg:grid-cols-[1fr_1.5fr]">
          <aside class="bg-slate-950 px-4 py-6 text-white sm:px-6 sm:py-8 lg:px-8">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-black uppercase tracking-[0.28em] text-cyan-300">Self Check-In</p>
                <h2 class="mt-3 text-3xl font-black tracking-tight">Identity confirmation</h2>
                <p class="mt-3 max-w-md text-sm leading-6 text-slate-300">
                  Verify your identity using Didit secure verification flow to unlock your digital room key.
                </p>
              </div>
              <button
                type="button"
                (click)="cancel()"
                class="rounded-2xl border border-white/15 bg-white/5 p-3 text-white transition hover:bg-white/10"
                aria-label="Close verification"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="mt-6 rounded-[28px] border border-white/10 bg-white/5 p-4 sm:mt-8 sm:p-5">
              <div class="flex items-center gap-3">
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-300">
                  <mat-icon>verified_user</mat-icon>
                </div>
                <div>
                  <p class="text-xs font-black uppercase tracking-[0.24em] text-cyan-300">Stay Access</p>
                  <p class="text-lg font-black">{{ hotelName || 'Hotel stay' }}</p>
                </div>
              </div>

              <div class="mt-5 space-y-3 text-sm">
                <div class="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-3">
                  <span class="text-slate-300">Room</span>
                  <span class="font-bold text-white">{{ roomLabel || 'Assigned at check-in' }}</span>
                </div>
                <div class="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-3">
                  <span class="text-slate-300">Guest</span>
                  <span class="font-bold text-white">{{ customerName || 'Primary guest' }}</span>
                </div>
                <div class="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-3">
                  <span class="text-slate-300">Reference</span>
                  <span class="font-mono text-xs font-bold text-white">{{ bookingReference || 'Pending' }}</span>
                </div>
              </div>
            </div>

            <div class="mt-10 rounded-[28px] border border-cyan-300/20 bg-cyan-400/5 p-5">
              <div class="flex items-center gap-4">
                <img src="https://didit.me/favicon.ico" alt="Didit" class="h-8 w-8 rounded-lg">
                <div>
                  <p class="text-sm font-bold text-white">Powered by Didit</p>
                  <p class="text-xs text-slate-400">Secure & automated identity verification</p>
                </div>
              </div>
              <p class="mt-4 text-xs leading-5 text-slate-400">
                Didit uses AI-driven face match and OCR technology to verify your identity in seconds. Your data is encrypted and handled securely.
              </p>
            </div>
          </aside>

          <section class="flex flex-col justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-12">
            @if (error()) {
              <div class="mb-8 rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700">
                <div class="flex items-center gap-3">
                  <mat-icon class="text-red-500">error_outline</mat-icon>
                  <p class="font-bold">Verification issue</p>
                </div>
                <p class="mt-2 pl-9">{{ error() }}</p>
              </div>
            }

            @if (!verification.verified && verification.status !== 'manual_review') {
              <div class="text-center">
                <div class="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                  <mat-icon class="text-5xl">face</mat-icon>
                </div>
                <h3 class="mt-6 text-3xl font-black tracking-tight text-slate-950">Verify your identity</h3>
                <p class="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-600">
                  To complete your self check-in and receive your smart room key, please verify your identity using our automated verification partner.
                </p>

                <div class="mt-10 space-y-4">
                  <button
                    type="button"
                    (click)="startDiditVerification()"
                    [disabled]="isVerifying()"
                    class="group flex w-full items-center justify-center gap-3 rounded-[24px] bg-slate-950 py-5 text-lg font-black text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    @if (isVerifying()) {
                      <div class="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                      <span>Initializing...</span>
                    } @else {
                      <mat-icon>shield_with_heart</mat-icon>
                      <span>Start Secure Verification</span>
                      <mat-icon class="transition-transform group-hover:translate-x-1">arrow_forward</mat-icon>
                    }
                  </button>

                  @if (mobileQrCodeImage) {
                    <div class="my-6 flex items-center gap-4">
                      <div class="h-px flex-1 bg-slate-100"></div>
                      <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400">OR CONTINUE ON MOBILE</span>
                      <div class="h-px flex-1 bg-slate-100"></div>
                    </div>

                    <div class="mx-auto max-w-[240px] rounded-[32px] border-4 border-slate-900/5 bg-white p-4 shadow-sm">
                      <img [src]="mobileQrCodeImage" alt="Scan to verify on mobile" class="w-full h-auto rounded-xl">
                      <p class="mt-3 text-[10px] font-black uppercase text-slate-400">Scan QR Code</p>
                    </div>
                  }

                  <button
                    type="button"
                    (click)="requestManualVerification()"
                    class="w-full rounded-[24px] border border-slate-200 py-4 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    Use front desk check-in instead
                  </button>
                </div>

                <div class="mt-12 grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div class="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                      <mat-icon>document_scanner</mat-icon>
                    </div>
                    <p class="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">ID Scan</p>
                  </div>
                  <div>
                    <div class="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                      <mat-icon>videocam</mat-icon>
                    </div>
                    <p class="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Liveness</p>
                  </div>
                  <div>
                    <div class="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                      <mat-icon>lock</mat-icon>
                    </div>
                    <p class="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Encrypted</p>
                  </div>
                </div>
              </div>
            } @else {
              <div class="space-y-8">
                <div class="rounded-[40px] border p-8 text-center"
                  [class.border-emerald-200]="verification.verified"
                  [class.bg-emerald-50]="verification.verified"
                  [class.border-amber-200]="!verification.verified"
                  [class.bg-amber-50]="!verification.verified">
                  
                  <div
                    [class]="'mx-auto flex h-24 w-24 items-center justify-center rounded-full ' +
                      (verification.verified ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white')"
                  >
                    <mat-icon class="text-5xl">{{ verification.verified ? 'check_circle' : 'pending_actions' }}</mat-icon>
                  </div>

                  <h3 class="mt-8 text-3xl font-black tracking-tight text-slate-950">
                    {{ verification.verified ? 'Verification successful!' : 'Verification pending review' }}
                  </h3>
                  
                  <p class="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-600">
                    {{ verification.verified
                      ? 'Your identity has been confirmed by Didit. You are now ready to complete your self check-in and access your room.'
                      : verification.manualReviewReason || 'Your verification is being reviewed by hotel staff. Please wait a moment or proceed to the front desk.' }}
                  </p>
                </div>

                <div class="flex flex-col gap-4 sm:flex-row">
                  @if (!verification.verified) {
                    <button
                      type="button"
                      (click)="startDiditVerification()"
                      class="flex-1 rounded-2xl border border-slate-300 py-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      Retry Verification
                    </button>
                  }
                  <button
                    type="button"
                    (click)="complete()"
                    class="flex-[2] rounded-2xl py-4 text-lg font-black text-white transition shadow-lg"
                    [class.bg-emerald-600]="verification.verified"
                    [class.hover:bg-emerald-700]="verification.verified"
                    [class.bg-slate-950]="!verification.verified"
                    [class.hover:bg-slate-800]="!verification.verified"
                  >
                    {{ verification.verified ? 'Issue Smart Key' : 'Continue to Dashboard' }}
                  </button>
                </div>
              </div>
            }
          </section>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class IdentityVerificationComponent implements OnInit {
  private readonly hotelService = inject(HotelService);
  private readonly destroyRef = inject(DestroyRef);

  @Input() bookingId = '';
  @Input() token = '';
  @Input() bookingReference = '';
  @Input() customerName = '';
  @Input() customerEmail = '';
  @Input() customerPhone = '';
  @Input() hotelName = '';
  @Input() roomLabel = '';
  @Input() mobileSessionUrl = '';
  @Input() mobileQrCodeImage = '';

  @Output() verified = new EventEmitter<IdentityVerification>();
  @Output() cancelled = new EventEmitter<void>();
  @Output() manualVerificationRequested = new EventEmitter<void>();

  verification: IdentityVerification = {
    bookingReference: '',
    idType: 'passport',
    idNumber: '',
    fullName: '',
    verified: false,
    status: 'pending',
    manualReviewReason: ''
  };

  isVerifying = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.verification.bookingReference = this.bookingReference || '';
    this.verification.fullName = this.customerName || '';
    
    // Configure Didit SDK
    DiditSdk.shared.onComplete = (result) => {
      console.log('🏁 Didit verification result:', result);
      if (result.type === 'completed' && result.session) {
        this.handleDiditComplete(result.session);
      } else if (result.type === 'cancelled') {
        console.log('⏹️ Didit verification cancelled');
        this.isVerifying.set(false);
        this.error.set('Verification was cancelled. Please try again if you want to use self check-in.');
      } else if (result.type === 'failed') {
        console.error('❌ Didit verification error:', result.error);
        this.error.set(result.error?.message || 'An error occurred during the verification process. Please try again.');
        this.isVerifying.set(false);
      }
    };

    // Start SSE synchronization stream immediately to catch mobile updates
    this.setupSseSync();
  }

  private setupSseSync(): void {
    if (!this.bookingId) return;

    const streamUrl = this.hotelService.getIdentityVerificationStreamUrl(this.bookingId, this.token);
    console.log('📡 Starting Identity SSE Sync:', streamUrl);
    
    const eventSource = new EventSource(streamUrl);

    eventSource.addEventListener('identity-verification-updated', (event: any) => {
      try {
        const payload = JSON.parse(event.data);
        console.log('📡 SSE Update Received:', payload);
        
        if (payload.status === 'success' && payload.data?.verification) {
          this.handleSseUpdate(payload.data.verification);
        }
      } catch (err) {
        console.error('❌ Error parsing Identity SSE event:', err);
      }
    });

    eventSource.onerror = (err) => {
      console.warn('⚠️ Identity SSE stream connection error - will retry:', err);
    };

    this.destroyRef.onDestroy(() => {
      console.log('🔌 Closing Identity SSE Sync');
      eventSource.close();
    });
  }

  private handleSseUpdate(session: any): void {
    console.log('🔄 Syncing mobile verification status:', session.status);
    
    // If the session is already finished, update local state
    const finishedStatuses = ['verified', 'manual_review', 'rejected', 'cancelled'];
    
    if (finishedStatuses.includes(session.status)) {
      this.isVerifying.set(false);
      
      const isApproved = session.status === 'verified';
      this.verification.status = session.status;
      this.verification.verified = isApproved;
      this.verification.manualReviewReason = session.failureReason || '';
      
      // Map extracted identity if available
      if (session.extractedIdentity) {
        this.verification.extractedName = session.extractedIdentity.fullName;
        this.verification.extractedDob = session.extractedIdentity.dateOfBirth;
      }

      // Automatically transition if finished
      this.complete();
    }
  }

  startDiditVerification(): void {
    if (!this.bookingId) return;

    this.isVerifying.set(true);
    this.error.set('');

    const callbackUrl = `${window.location.origin}/identity-callback`;

    this.hotelService.createDiditSession(this.bookingId, callbackUrl)
      .subscribe({
        next: (response) => {
          if (response.status === 'success' && response.data.url) {
            DiditSdk.shared.startVerification({
              url: response.data.url
            });
          } else {
            this.error.set(response.message || 'Failed to initialize verification session.');
            this.isVerifying.set(false);
          }
        },
        error: (err) => {
          console.error('Failed to create Didit session:', err);
          this.error.set('Communication with verification service failed.');
          this.isVerifying.set(false);
        }
      });
  }

  private handleDiditComplete(session: any): void {
    this.isVerifying.set(false);
    
    // We update our local state and wait for the backend to sync
    // In a real flow, Didit would call our webhook, or we poll for status.
    
    const status = session.status;
    const isApproved = status === 'Approved' || status === 'Completed' || status === 'verified';
    
    this.verification.status = status === 'Approved' ? 'verified' : 'manual_review';
    this.verification.verified = isApproved;
    
    if (!isApproved) {
      if (session.decision === 'Declined' || status === 'Declined') {
        this.verification.manualReviewReason = 'Your automated verification was declined. Our front desk team will manually check your documents and update your status shortly.';
      } else {
        this.verification.manualReviewReason = 'Your identity verification is pending manual review by hotel staff. Please wait a moment or proceed to the front desk.';
      }
    }

    // Submit the external session result to our backend to finalize the booking
    this.hotelService.submitIdentityVerification(this.bookingId, {
      provider: 'didit',
      externalSessionId: session.sessionId || session.session_id,
      verified: isApproved,
      status: this.verification.status
    }, 'web').subscribe({
      next: (response: any) => {
        if (response.status === 'success') {
          // Always complete after successful submission so the parent can proceed
          this.complete();
        } else {
          this.error.set(response.message || 'Verification submitted but failed to update status.');
        }
      },
      error: (err) => {
        console.error('Failed to submit identity verification result:', err);
        this.error.set('Verification completed but we could not notify our server. Please inform the front desk.');
      }
    });
  }

  complete(): void {
    this.verified.emit({
      ...this.verification,
      verifiedAt: new Date()
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }

  requestManualVerification(): void {
    this.manualVerificationRequested.emit();
  }
}
