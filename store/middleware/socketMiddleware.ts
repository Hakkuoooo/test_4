import type { Middleware } from '@reduxjs/toolkit';
import { createRealtimeClient, type RealtimeClient } from '@/lib/realtime/socket';
import {
  socketConnected,
  socketDisconnected,
  presenceUpdated,
  presenceLeft,
  documentVersionAdvanced,
} from '../slices/collabSlice';

/**
 * Owns the Socket.io client lifecycle and bridges its events into Redux.
 *
 * Lives at the middleware layer (not a hook) because the socket is a
 * singleton that must outlive component mounts and survive route changes.
 */
export const socketMiddleware: Middleware = (storeApi) => {
  let client: RealtimeClient | null = null;
  let unsub: (() => void) | null = null;

  return (next) => (action) => {
    const a = action as { type: string; payload?: unknown };

    if (a.type === 'auth/sessionLoaded') {
      const session = a.payload as { userId: string; tenantId: string };
      client?.disconnect();
      client = createRealtimeClient({
        url: process.env.NEXT_PUBLIC_REALTIME_URL,
        token: session.userId,
        tenantId: session.tenantId,
      });
      unsub = client.on((event) => {
        if (event.kind === 'presence') {
          if (event.payload.type === 'leave') {
            storeApi.dispatch(
              presenceLeft({
                resourceId: event.payload.resourceId,
                userId: event.payload.userId,
              }),
            );
          } else {
            storeApi.dispatch(
              presenceUpdated({
                userId: event.payload.userId,
                displayName: event.payload.displayName,
                resourceId: event.payload.resourceId,
                cursor: event.payload.cursor,
                lastSeen: Date.now(),
              }),
            );
          }
        } else if (event.kind === 'op') {
          storeApi.dispatch(
            documentVersionAdvanced({
              resourceId: event.payload.resourceId,
              version: event.payload.version,
            }),
          );
        }
      });
      storeApi.dispatch(socketConnected());
    }

    if (a.type === 'auth/sessionCleared') {
      unsub?.();
      client?.disconnect();
      client = null;
      storeApi.dispatch(socketDisconnected());
    }

    return next(action);
  };
};
