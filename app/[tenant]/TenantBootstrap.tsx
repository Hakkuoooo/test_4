'use client';

import { useEffect } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { tenantSet } from '@/store/slices/tenantSlice';
import { sessionLoaded } from '@/store/slices/authSlice';
import type { Tenant } from '@/lib/tenant/context';

/**
 * Hydrates Redux with the tenant + a mock session on first render.
 * In production this reads the session from a Server Component prop instead.
 */
export function TenantBootstrap({ tenant }: { tenant: Tenant }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(tenantSet(tenant));
    dispatch(
      sessionLoaded({
        userId: 'demo-user',
        email: 'demo@example.com',
        displayName: 'Demo User',
        tenantId: tenant.id,
        roles: ['admin'],
        expiresAt: Date.now() + 1000 * 60 * 60 * 24,
      }),
    );
  }, [dispatch, tenant]);
  return null;
}
