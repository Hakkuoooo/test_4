import { can, expandRolePermissions, requirePermission, PermissionDeniedError } from '@/lib/auth/rbac';

describe('rbac', () => {
  describe('expandRolePermissions', () => {
    it('inherits permissions from parent roles', () => {
      const member = expandRolePermissions('member');
      expect(member.has('project:read')).toBe(true); // from guest
      expect(member.has('project:create')).toBe(true); // own
    });

    it('admin inherits the full chain', () => {
      const admin = expandRolePermissions('admin');
      expect(admin.has('project:read')).toBe(true);
      expect(admin.has('project:create')).toBe(true);
      expect(admin.has('project:update')).toBe(true);
      expect(admin.has('project:delete')).toBe(true);
      expect(admin.has('audit:read')).toBe(true);
    });

    it('owner has tenant settings write', () => {
      const owner = expandRolePermissions('owner');
      expect(owner.has('tenant:settings:write')).toBe(true);
      expect(owner.has('tenant:delete')).toBe(true);
    });
  });

  describe('can', () => {
    it('grants explicit permissions', () => {
      expect(can(['admin'], 'project:delete', { userId: 'u1', tenantId: 't1' })).toBe(true);
    });

    it('denies missing permissions', () => {
      expect(can(['guest'], 'project:delete', { userId: 'u1', tenantId: 't1' })).toBe(false);
    });

    it('grants :own variant when actor is the resource owner', () => {
      expect(
        can(['member'], 'project:update', {
          userId: 'u1',
          tenantId: 't1',
          resourceOwnerId: 'u1',
        }),
      ).toBe(true);
    });

    it('denies :own variant for non-owners', () => {
      expect(
        can(['member'], 'project:update', {
          userId: 'u1',
          tenantId: 't1',
          resourceOwnerId: 'u2',
        }),
      ).toBe(false);
    });

    it('blocks cross-tenant resource access', () => {
      expect(
        can(['admin'], 'project:read', {
          userId: 'u1',
          tenantId: 't1',
          resourceTenantId: 't2',
        }),
      ).toBe(false);
    });
  });

  describe('requirePermission', () => {
    it('throws PermissionDeniedError on miss', () => {
      expect(() =>
        requirePermission(['guest'], 'project:delete', { userId: 'u', tenantId: 't' }),
      ).toThrow(PermissionDeniedError);
    });

    it('passes on hit', () => {
      expect(() =>
        requirePermission(['admin'], 'project:read', { userId: 'u', tenantId: 't' }),
      ).not.toThrow();
    });
  });
});
