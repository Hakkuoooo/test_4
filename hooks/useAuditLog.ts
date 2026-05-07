'use client';

import { useCallback } from 'react';
import { useAppSelector } from '@/store/hooks';
import { audit } from '@/lib/audit/logger';

/**
 * Returns a function that emits an audit event scoped to the current session.
 * Use for UI-side events (file viewed, settings opened) that don't go through
 * Redux. Server-side and Redux mutations are already covered by the audit
 * middleware.
 */
export function useAuditLog() {
  const session = useAppSelector((s) => s.auth.session);
  return useCallback(
    (action: string, resource: { type: string; id: string }) => {
      if (!session) return;
      void audit({
        tenantId: session.tenantId,
        actorId: session.userId,
        action,
        resource,
      });
    },
    [session],
  );
}
