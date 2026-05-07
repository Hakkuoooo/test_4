'use client';

import { useEffect } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Tooltip } from '@/components/ui/Tooltip';
import { usePresence } from '@/hooks/usePresence';
import { useAppDispatch } from '@/store/hooks';
import { presenceUpdated } from '@/store/slices/collabSlice';

export function PresenceBar({ resourceId }: { resourceId: string }) {
  const presences = usePresence(resourceId);
  const dispatch = useAppDispatch();

  useEffect(() => {
    // demo: synthesize a couple of remote presences so the UI shows something
    // even without a Socket.io server attached.
    const fakeUsers = [
      { userId: 'alice', displayName: 'Alice Johnson' },
      { userId: 'bob', displayName: 'Bob Lee' },
    ];
    const tick = setInterval(() => {
      for (const u of fakeUsers) {
        dispatch(presenceUpdated({ ...u, resourceId, lastSeen: Date.now() }));
      }
    }, 10_000);
    for (const u of fakeUsers) {
      dispatch(presenceUpdated({ ...u, resourceId, lastSeen: Date.now() }));
    }
    return () => clearInterval(tick);
  }, [dispatch, resourceId]);

  if (presences.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500">{presences.length} viewing</span>
      <div className="flex -space-x-2">
        {presences.slice(0, 5).map((p) => (
          <Tooltip key={p.userId} label={p.displayName}>
            <Avatar name={p.displayName} size="sm" />
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
