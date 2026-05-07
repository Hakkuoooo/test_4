'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/store/hooks';
import type { Presence } from '@/store/slices/collabSlice';

/**
 * Returns the list of presences for `resourceId`, excluding the current user.
 * Stale presences (no heartbeat in 30s) are filtered out client-side so the
 * cursor count stays honest even if a `leave` event was missed.
 */
export function usePresence(resourceId: string): Presence[] {
  const room = useAppSelector((s) => s.collab.presence[resourceId]);
  const me = useAppSelector((s) => s.auth.session?.userId);

  return useMemo(() => {
    if (!room) return [];
    const cutoff = Date.now() - 30_000;
    return Object.values(room).filter((p) => p.userId !== me && p.lastSeen > cutoff);
  }, [room, me]);
}
