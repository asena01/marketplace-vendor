import { Injectable, NgZone } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { apiConfig } from '../config/api-config';

export interface SmartLockBellRealtimeEvent {
  event?: string;
  deviceId: string;
  bellCount: number;
  recentEvents?: Array<{
    code: string;
    value: string;
    event_time: number;
    raw?: any;
  }>;
  lastEventTime?: number | null;
  updatedAt?: string;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SmartLockBellRealtimeService {
  private socket: Socket | null = null;
  private readonly apiBaseUrl = this.resolveApiBaseUrl();
  private readonly socketBaseUrl = this.resolveSocketBaseUrl();
  private readonly socketPath = '/socket.io';
  private readonly socketTransports = this.resolveSocketTransports();
  private readonly listeners = new Map<string, Set<(event: SmartLockBellRealtimeEvent) => void>>();
  private readonly subscribedDeviceIds = new Set<string>();
  private readonly eventSources = new Map<string, EventSource>();

  constructor(private ngZone: NgZone) {}

  subscribe(deviceId: string, onEvent: (event: SmartLockBellRealtimeEvent) => void): () => void {
    if (!deviceId) {
      return () => undefined;
    }

    let deviceListeners = this.listeners.get(deviceId);
    if (!deviceListeners) {
      deviceListeners = new Set();
      this.listeners.set(deviceId, deviceListeners);
    }
    deviceListeners.add(onEvent);

    if (this.shouldUseSocketIo()) {
      this.ensureSocket();
      if (!this.subscribedDeviceIds.has(deviceId)) {
        this.subscribedDeviceIds.add(deviceId);
        this.socket?.emit('subscribe-smart-lock-bell', { deviceId });
      }
    } else {
      this.ensureEventSource(deviceId);
    }

    return () => {
      const currentListeners = this.listeners.get(deviceId);
      currentListeners?.delete(onEvent);
      if (currentListeners && currentListeners.size === 0) {
        this.listeners.delete(deviceId);
        this.subscribedDeviceIds.delete(deviceId);
        this.stopEventSource(deviceId);
        this.socket?.emit('unsubscribe-smart-lock-bell', { deviceId });
      }
    };
  }

  private ensureSocket(): void {
    if (!this.shouldUseSocketIo() || this.socket) {
      return;
    }

    this.socket = io(this.socketBaseUrl, {
      path: this.socketPath,
      transports: this.socketTransports
    });

    this.socket.on('connect', () => {
      this.subscribedDeviceIds.forEach((deviceId) => {
        this.socket?.emit('subscribe-smart-lock-bell', { deviceId });
      });
    });

    this.socket.on('smart-lock-bell-updated', (payload: SmartLockBellRealtimeEvent) => {
      this.emitToListeners(payload);
    });
  }

  private ensureEventSource(deviceId: string): void {
    if (this.eventSources.has(deviceId)) {
      return;
    }

    const hotelId = this.resolveHotelId();
    if (!hotelId) {
      this.emitToListeners({
        event: 'smart-lock-bell-updated',
        deviceId,
        bellCount: 0,
        recentEvents: [],
        lastEventTime: null,
        updatedAt: new Date().toISOString(),
        error: 'Missing hotel ID for bell stream.'
      });
      return;
    }

    const source = new EventSource(`${this.apiBaseUrl}/hotels/${hotelId}/devices/${deviceId}/bell-stream`);
    const forward = (rawEvent: MessageEvent<string>) => {
      this.ngZone.run(() => {
        try {
          this.emitToListeners(JSON.parse(rawEvent.data) as SmartLockBellRealtimeEvent);
        } catch {
          this.emitToListeners({
            event: 'smart-lock-bell-updated',
            deviceId,
            bellCount: 0,
            recentEvents: [],
            lastEventTime: null,
            updatedAt: new Date().toISOString(),
            error: 'Invalid bell stream payload.'
          });
        }
      });
    };

    const handleError = () => {
      this.emitToListeners({
        event: 'smart-lock-bell-updated',
        deviceId,
        bellCount: 0,
        recentEvents: [],
        lastEventTime: null,
        updatedAt: new Date().toISOString(),
        error: 'Bell stream disconnected.'
      });
    };

    source.addEventListener('smart-lock-bell-updated', forward as EventListener);
    source.addEventListener('connected', forward as EventListener);
    source.onerror = handleError;
    this.eventSources.set(deviceId, source);
  }

  private stopEventSource(deviceId: string): void {
    const source = this.eventSources.get(deviceId);
    if (source) {
      source.close();
      this.eventSources.delete(deviceId);
    }
  }

  private emitToListeners(payload: SmartLockBellRealtimeEvent): void {
    const deviceListeners = this.listeners.get(payload.deviceId);
    if (!deviceListeners || deviceListeners.size === 0) {
      return;
    }

    this.ngZone.run(() => {
      deviceListeners.forEach((listener) => listener(payload));
    });
  }

  private resolveHotelId(): string | null {
    return localStorage.getItem('hotelId') || '69d0eca53b2942a9fc4c58e2';
  }

  private shouldUseSocketIo(): boolean {
    try {
      const parsed = new URL(this.apiBaseUrl);
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    } catch {
      return false;
    }
  }

  private resolveSocketBaseUrl(): string {
    try {
      const parsed = new URL(this.apiBaseUrl);
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return 'https://finsmart-track.onrender.com';
    }
  }

  private resolveApiBaseUrl(): string {
    try {
      return apiConfig.getApiBaseUrl().replace(/\/$/, '');
    } catch {
      return 'https://finsmart-track.onrender.com';
    }
  }

  private resolveSocketTransports(): Array<'polling' | 'websocket'> {
    try {
      const parsed = new URL(this.apiBaseUrl);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return ['websocket', 'polling'];
      }
      return ['polling'];
    } catch {
      return ['polling'];
    }
  }
}
