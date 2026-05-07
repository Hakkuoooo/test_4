'use client';

import { useAppSelector } from '@/store/hooks';

export function useTenant() {
  return useAppSelector((s) => s.tenant.current);
}

export function useTenantId(): string | null {
  return useAppSelector((s) => s.tenant.current?.id ?? null);
}
