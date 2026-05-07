/**
 * Socket.io client wrapper with tenant-scoped rooms and reconnection backoff.
 *
 * The actual Socket.io server lives outside this repo (would be a separate
 * Node service). This module exposes a small typed surface that the rest of
 * the app uses, plus a no-op fallback for environments where the server isn't
 * reachable — so the UI never throws on a dev machine without the backend.
 */

import { io, type Socket } from 'socket.io-client';

export interface PresenceEvent {
  type: 'join' | 'leave' | 'cursor';
  userId: string;
  displayName: string;
  resourceId: string;
  cursor?: { line: number; col: number };
}

export interface DocumentOpEvent {
  resourceId: string;
  version: number;
  authorId: string;
  ops: import('./ot').OpSequence;
}

export type RealtimeEvent =
  | { kind: 'presence'; payload: PresenceEvent }
  | { kind: 'op'; payload: DocumentOpEvent };

export interface RealtimeClient {
  joinRoom(resourceId: string): void;
  leaveRoom(resourceId: string): void;
  emitOp(event: DocumentOpEvent): void;
  emitPresence(event: PresenceEvent): void;
  on(handler: (event: RealtimeEvent) => void): () => void;
  disconnect(): void;
}

class SocketIORealtimeClient implements RealtimeClient {
  private socket: Socket;
  private handlers = new Set<(e: RealtimeEvent) => void>();

  constructor(url: string, token: string, tenantId: string) {
    this.socket = io(url, {
      auth: { token, tenantId },
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5_000,
      transports: ['websocket'],
    });

    this.socket.on('presence', (p: PresenceEvent) => this.fan({ kind: 'presence', payload: p }));
    this.socket.on('op', (p: DocumentOpEvent) => this.fan({ kind: 'op', payload: p }));
  }

  private fan(e: RealtimeEvent) {
    for (const h of this.handlers) h(e);
  }

  joinRoom(resourceId: string) {
    this.socket.emit('join', { resourceId });
  }
  leaveRoom(resourceId: string) {
    this.socket.emit('leave', { resourceId });
  }
  emitOp(event: DocumentOpEvent) {
    this.socket.emit('op', event);
  }
  emitPresence(event: PresenceEvent) {
    this.socket.emit('presence', event);
  }
  on(handler: (event: RealtimeEvent) => void) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }
  disconnect() {
    this.socket.disconnect();
    this.handlers.clear();
  }
}

class NoopRealtimeClient implements RealtimeClient {
  joinRoom() {}
  leaveRoom() {}
  emitOp() {}
  emitPresence() {}
  on() {
    return () => {};
  }
  disconnect() {}
}

export function createRealtimeClient(opts: {
  url?: string;
  token?: string;
  tenantId: string;
}): RealtimeClient {
  if (!opts.url || !opts.token) return new NoopRealtimeClient();
  try {
    return new SocketIORealtimeClient(opts.url, opts.token, opts.tenantId);
  } catch {
    return new NoopRealtimeClient();
  }
}
