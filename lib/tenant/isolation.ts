/**
 * Tenant isolation guards.
 *
 * Defense-in-depth principle: every data access path passes through
 * `assertTenantScope` so a missing/incorrect WHERE clause becomes a thrown
 * exception in dev/CI rather than a silent cross-tenant leak in prod.
 *
 * In a real deployment this is paired with Postgres RLS — see SECURITY.md
 * for the policy template.
 */

export class CrossTenantAccessError extends Error {
  constructor(expected: string, actual: string) {
    super(`Cross-tenant access blocked: expected tenant ${expected}, got ${actual}`);
    this.name = 'CrossTenantAccessError';
  }
}

export function assertTenantScope(
  expectedTenantId: string,
  resource: { tenantId: string },
): void {
  if (resource.tenantId !== expectedTenantId) {
    throw new CrossTenantAccessError(expectedTenantId, resource.tenantId);
  }
}

export function filterByTenant<T extends { tenantId: string }>(
  resources: T[],
  tenantId: string,
): T[] {
  return resources.filter((r) => r.tenantId === tenantId);
}

/**
 * Wraps a query function so the tenantId is always injected as the first
 * filter, even if the caller forgets. Belt-and-suspenders alongside RLS.
 */
export function withTenantScope<TArgs extends unknown[], TResult>(
  tenantId: string,
  query: (tenantId: string, ...args: TArgs) => TResult,
): (...args: TArgs) => TResult {
  return (...args: TArgs) => query(tenantId, ...args);
}
