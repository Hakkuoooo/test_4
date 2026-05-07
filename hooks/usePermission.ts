'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/store/hooks';
import { can, type Permission, type PermissionContext } from '@/lib/auth/rbac';

/**
 * Hook returning whether the current session can perform `permission`.
 *
 * `extra` lets callers supply resource-owner info for `:own` checks; the
 * tenant and userId are pulled from the active session automatically.
 */
export function usePermission(
  permission: Permission,
  extra?: Pick<PermissionContext, 'resourceOwnerId' | 'resourceTenantId'>,
): boolean {
  const session = useAppSelector((s) => s.auth.session);
  return useMemo(() => {
    if (!session) return false;
    return can(session.roles, permission, {
      userId: session.userId,
      tenantId: session.tenantId,
      ...extra,
    });
  }, [session, permission, extra]);
}
