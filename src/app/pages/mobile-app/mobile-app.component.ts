import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotelService } from '../../services/hotel.service';
import { DiditSdk } from '@didit-protocol/sdk-web';

@Component({
  selector: 'app-mobile-app',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule],
  template: `
    <div class="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#ecfeff_50%,#f8fafc_100%)] px-4 py-6 text-slate-900 sm:px-6">
      <div class="mx-auto max-w-2xl space-y-6">
        <section class="overflow-hidden rounded-[40px] border border-cyan-100 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.10)]">
          <div class="border-b border-cyan-100 bg-[linear-gradient(135deg,#083344_0%,#0f172a_100%)] px-6 py-8 text-white">
            <p class="text-xs font-black uppercase tracking-[0.28em] text-cyan-300">Identity Verification</p>
            <h1 class="mt-3 text-3xl font-black tracking-tight">Complete your check-in</h1>
            <p class="mt-3 text-sm leading-6 text-slate-300">
              Please verify your identity using our secure partner, Didit, to unlock your room access.
            </p>
          </div>

          <div class="px-6 py-8">
            @if (!isMobileFlow()) {
              <div class="rounded-[32px] border border-slate-200 bg-slate-50 p-8 text-center">
                <mat-icon class="text-6xl text-slate-300">qr_code_scanner</mat-icon>
                <p class="mt-6 text-xl font-black text-slate-900">Scan the QR from the desktop app</p>
                <p class="mt-3 text-sm leading-6 text-slate-600">
                  This mobile session must be started from the guest check-in portal.
                </p>
                <a
                  routerLink="/customer-dashboard"
                  class="mt-8 inline-flex rounded-2xl bg-slate-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
                >
                  Go to Dashboard
                </a>
              </div>
            } @else {
              @if (isLoading()) {
                <div class="py-12 text-center">
                  <div class="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-cyan-600 border-t-transparent"></div>
                  <p class="mt-6 font-bold text-slate-900">Preparing verification flow...</p>
                </div>
              } @else if (loadError()) {
                <div class="rounded-3xl border border-red-200 bg-red-50 p-6 text-center">
                  <mat-icon class="text-4xl text-red-500">error_outline</mat-icon>
                  <p class="mt-4 font-black text-slate-900">Session Error</p>
                  <p class="mt-2 text-sm text-red-700">{{ loadError() }}</p>
                </div>
              } @else {
                <div class="space-y-8">
                  <div class="rounded-3xl border border-slate-100 bg-slate-50 p-5">
                    <div class="flex items-center gap-4">
                      <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                        <mat-icon class="text-cyan-600">hotel</mat-icon>
                      </div>
                      <div>
                        <p class="text-xs font-black uppercase tracking-wider text-slate-400">Booking Reference</p>
                        <p class="text-lg font-black text-slate-900">{{ bookingNumber() || bookingReference() }}</p>
                      </div>
                    </div>
                  </div>

                  @if (submitMessage()) {
                    <div class="rounded-2xl border p-4 text-center text-sm font-bold"
                      [class.border-emerald-200]="submitState() === 'success'"
                      [class.bg-emerald-50]="submitState() === 'success'"
                      [class.text-emerald-700]="submitState() === 'success'"
                      [class.border-amber-200]="submitState() === 'warning'"
                      [class.bg-amber-50]="submitState() === 'warning'"
                      [class.text-amber-800]="submitState() === 'warning'"
                      [class.border-red-200]="submitState() === 'error'"
                      [class.bg-red-50]="submitState() === 'error'"
                      [class.text-red-700]="submitState() === 'error'">
                      {{ submitMessage() }}
                    </div>
                  }

                  @if (!verificationCompleted()) {
                    <div class="text-center">
                      <div class="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                        <mat-icon class="text-4xl">camera_alt</mat-icon>
                      </div>
                      <h2 class="mt-6 text-2xl font-black text-slate-900">Ready to verify?</h2>
                      <p class="mt-3 text-sm text-slate-500">
                        You will be guided through a quick passport scan and a face matching step.
                      </p>

                      <button
                        type="button"
                        (click)="startDiditVerification()"
                        [disabled]="isSubmitting()"
                        class="mt-10 flex w-full items-center justify-center gap-3 rounded-[24px] bg-slate-950 py-5 text-lg font-black text-white transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        @if (isSubmitting()) {
                          <div class="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                        } @else {
                          <mat-icon>verified</mat-icon>
                          <span>Start Verification</span>
                        }
                      </button>
                    </div>
                  } @else {
                    <div class="text-center">
                      <div class="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <mat-icon class="text-4xl">check_circle</mat-icon>
                      </div>
                      <h2 class="mt-6 text-2xl font-black text-slate-900">All done!</h2>
                      <p class="mt-3 text-sm text-slate-500">
                        Verification submitted. You can now close this window and return to the guest portal.
                      </p>
                      
                      <div class="mt-8 rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
                        Status: {{ sessionStatusLabel() }}
                      </div>
                    </div>
                  }

                  <div class="mt-12 flex items-center justify-center gap-2 grayscale opacity-40">
                    <img src="https://didit.me/favicon.ico" alt="Didit" class="h-5 w-5 rounded">
                    <span class="text-[10px] font-black uppercase tracking-widest text-slate-950">Powered by Didit</span>
                  </div>
                </div>
              }
            }
          </div>
        </section>
      </div>
    </div>
  `
})
export class MobileAppComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly hotelService = inject(HotelService);

  readonly hotelId = signal('');
  readonly bookingId = signal('');
  readonly token = signal('');
  readonly bookingNumber = signal('');
  readonly bookingReference = signal('');
  readonly sessionStatus = signal('');
  readonly isLoading = signal(true);
  readonly isSubmitting = signal(false);
  readonly loadError = signal('');
  readonly submitMessage = signal('');
  readonly submitState = signal<'success' | 'warning' | 'error' | ''>('');
  readonly verificationCompleted = signal(false);

  ngOnInit(): void {
    const hotelId = this.route.snapshot.paramMap.get('hotelId') || '';
    const bookingId = this.route.snapshot.paramMap.get('bookingId') || '';
    const token = this.route.snapshot.queryParamMap.get('token') || '';

    this.hotelId.set(hotelId);
    this.bookingId.set(bookingId);
    this.token.set(token);

    if (!hotelId || !bookingId || !token) {
      this.isLoading.set(false);
      return;
    }

    this.hotelService.setHotelId(hotelId);
    this.hotelService.getIdentityVerificationSession(bookingId, token).subscribe((response) => {
      this.isLoading.set(false);

      if (response?.status === 'error' || !response?.data?.verification) {
        this.loadError.set(response?.message || 'This mobile identity session is invalid or expired.');
        return;
      }

      const verification = response.data.verification;
      this.bookingNumber.set(response.data.bookingNumber || '');
      this.bookingReference.set(verification.bookingReference || '');
      this.sessionStatus.set(verification.status || 'pending');
      
      if (verification.status === 'verified' || verification.status === 'manual_review') {
        this.verificationCompleted.set(true);
      }
    });

    // Configure Didit SDK
    DiditSdk.shared.onComplete = (result) => {
      if (result.type === 'completed' && result.session) {
        this.handleDiditComplete(result.session);
      } else if (result.type === 'cancelled' || result.type === 'failed') {
        this.isSubmitting.set(false);
        if (result.type === 'cancelled') {
          this.submitMessage.set('Verification was cancelled. Please try again.');
          this.submitState.set('warning');
        } else if (result.type === 'failed') {
          console.error('Didit Error:', result.error);
          this.submitMessage.set(result.error?.message || 'Verification process failed. Please try again.');
          this.submitState.set('error');
        }
      }
    };
  }

  isMobileFlow(): boolean {
    return !!this.hotelId() && !!this.bookingId() && !!this.token();
  }

  sessionStatusLabel(): string {
    const s = this.sessionStatus();
    if (s === 'verified') return 'Verified';
    if (s === 'manual_review') return 'Pending Staff Review';
    return 'Pending';
  }

  startDiditVerification(): void {
    this.isSubmitting.set(true);
    this.submitMessage.set('');
    
    this.hotelService.createDiditSession(this.bookingId())
      .subscribe({
        next: (response) => {
          if (response.status === 'success' && response.data.url) {
            DiditSdk.shared.startVerification({
              url: response.data.url
            });
          } else {
            this.submitMessage.set(response.message || 'Failed to start verification session.');
            this.submitState.set('error');
            this.isSubmitting.set(false);
          }
        },
        error: (err) => {
          this.submitMessage.set('Connection error. Please try again.');
          this.submitState.set('error');
          this.isSubmitting.set(false);
        }
      });
  }

  private handleDiditComplete(session: any): void {
    this.isSubmitting.set(false);
    this.verificationCompleted.set(true);
    
    const status = session.status;
    const isApproved = status === 'Approved' || status === 'Completed' || status === 'verified';
    this.sessionStatus.set(isApproved ? 'verified' : 'manual_review');

    if (!isApproved) {
      if (session.decision === 'Declined' || status === 'Declined') {
        this.submitMessage.set('Automated verification was declined. Front desk will review manually.');
        this.submitState.set('warning');
      } else {
        this.submitMessage.set('Verification pending manual staff review.');
        this.submitState.set('warning');
      }
    } else {
      this.submitMessage.set('Identity verified successfully!');
      this.submitState.set('success');
    }

    this.hotelService.submitIdentityVerification(this.bookingId(), {
      provider: 'didit',
      externalSessionId: session.sessionId || session.session_id,
      verified: isApproved,
      usedMobileQr: true
    }, 'mobile', this.token()).subscribe({
      next: (response: any) => {
        this.isSubmitting.set(false);
        if (response.status === 'success') {
          this.verificationCompleted.set(true);
        } else {
          this.submitMessage.set(response.message || 'Submission failed. Please contact the front desk.');
          this.submitState.set('error');
        }
      },
      error: (err) => {
        console.error('Failed to submit identity verification result:', err);
        this.isSubmitting.set(false);
        this.submitMessage.set('Completed verification but failed to notify hotel server. Please inform front desk.');
        this.submitState.set('error');
      }
    });
  }
}
