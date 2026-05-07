import {
  assertTenantScope,
  filterByTenant,
  withTenantScope,
  CrossTenantAccessError,
} from '@/lib/tenant/isolation';

describe('tenant isolation', () => {
  it('filterByTenant strips other-tenant rows', () => {
    const rows = [
      { id: 1, tenantId: 't_a' },
      { id: 2, tenantId: 't_b' },
      { id: 3, tenantId: 't_a' },
    ];
    expect(filterByTenant(rows, 't_a')).toEqual([
      { id: 1, tenantId: 't_a' },
      { id: 3, tenantId: 't_a' },
    ]);
  });

  it('assertTenantScope passes for matching tenant', () => {
    expect(() => assertTenantScope('t_a', { tenantId: 't_a' })).not.toThrow();
  });

  it('assertTenantScope throws CrossTenantAccessError on mismatch', () => {
    expect(() => assertTenantScope('t_a', { tenantId: 't_b' })).toThrow(CrossTenantAccessError);
  });

  it('withTenantScope injects tenantId as first arg', () => {
    const query = (tenantId: string, status: string) => `WHERE tenant_id=${tenantId} AND status=${status}`;
    const scoped = withTenantScope('t_a', query);
    expect(scoped('open')).toBe('WHERE tenant_id=t_a AND status=open');
  });
});
