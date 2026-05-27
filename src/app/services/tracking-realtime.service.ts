import { Injectable, NgZone } from '@angular/core';
import { io } from 'socket.io-client';
import { apiConfig } from '../config/api-config';

export interface OrderUpdateEvent {
  event: string;
  orderId: string;
  status: string;
  updatedAt: string;
  readyAt?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TrackingRealtimeService {
  private readonly socketBaseUrl = this.resolveSocketBaseUrl();
  private readonly socketPath = '/socket.io';

  constructor(private ngZone: NgZone) {}

  /**
   * Connect as a customer to receive updates for their orders
   */
  connectCustomer(userId: string, onUpdate: (event: OrderUpdateEvent) => void): () => void {
    const socket = io(this.socketBaseUrl, {
      path: this.socketPath,
      transports: ['websocket', 'polling'],
      query: { userId }
    });

    socket.on('order-updated', (payload: OrderUpdateEvent) => {
      this.ngZone.run(() => onUpdate(payload));
    });

    socket.on('connect', () => {
      console.log('✅ Tracking Socket connected as Customer:', userId);
    });

    return () => {
      console.log('🔌 Disconnecting Tracking Socket (Customer)');
      socket.disconnect();
    };
  }

  /**
   * Connect as a vendor to receive updates for their orders
   */
  connectVendor(vendorId: string, onUpdate: (event: OrderUpdateEvent) => void): () => void {
    const socket = io(this.socketBaseUrl, {
      path: this.socketPath,
      transports: ['websocket', 'polling'],
      query: { vendorId }
    });

    socket.on('order-updated', (payload: OrderUpdateEvent) => {
      this.ngZone.run(() => onUpdate(payload));
    });

    socket.on('connect', () => {
      console.log('✅ Tracking Socket connected as Vendor:', vendorId);
    });

    return () => {
      console.log('🔌 Disconnecting Tracking Socket (Vendor)');
      socket.disconnect();
    };
  }

  private resolveSocketBaseUrl(): string {
    try {
      const apiBaseUrl = apiConfig.getApiBaseUrl().replace(/\/$/, '');
      const parsed = new URL(apiBaseUrl);
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return 'https://finsmart-track.onrender.com';
    }
  }
}
