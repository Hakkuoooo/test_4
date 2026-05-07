'use client';

import { useTenant } from './useTenant';

/**
 * Plan-gated feature flags.
 *
 * Wired off the tenant's plan (free/team/enterprise) for the demo. Production
 * would layer LaunchDarkly/GrowthBook on top, but keeping the API the same
 * means callers don't change.
 */
const FLAGS_BY_PLAN: Record<string, Set<string>> = {
  free: new Set(['basic-charts']),
  team: new Set(['basic-charts', 'advanced-charts', 'export-csv']),
  enterprise: new Set(['basic-charts', 'advanced-charts', 'export-csv', 'export-pdf', 'audit-ui', 'sso']),
};

export function useFeatureFlag(flag: string): boolean {
  const tenant = useTenant();
  if (!tenant) return false;
  return FLAGS_BY_PLAN[tenant.plan]?.has(flag) ?? false;
}
