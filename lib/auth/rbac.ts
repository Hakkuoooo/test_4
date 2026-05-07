/**
 * Role-Based Access Control with permission inheritance.
 *
 * Permissions are encoded as `resource:action` strings (e.g. `project:read`).
 * Roles compose other roles to inherit their permissions, allowing the matrix
 * to be defined declaratively rather than copy-pasted.
 */

export type Permission = string;

export interface Role {
  name: string;
  inherits?: string[];
  permissions: Permission[];
}

export interface PermissionContext {
  userId: string;
  tenantId: string;
  resourceOwnerId?: string;
  resourceTenantId?: string;
}

export const ROLES: Record<string, Role> = {
  guest: {
    name: 'guest',
    permissions: ['project:read'],
  },
  member: {
    name: 'member',
    inherits: ['guest'],
    permissions: ['project:create', 'project:update:own', 'comment:create', 'comment:update:own'],
  },
  manager: {
    name: 'manager',
    inherits: ['member'],
    permissions: ['project:update', 'project:delete:own', 'team:read', 'analytics:read'],
  },
  admin: {
    name: 'admin',
    inherits: ['manager'],
    permissions: [
      'project:delete',
      'team:write',
      'billing:read',
      'audit:read',
      'tenant:settings:read',
    ],
  },
  owner: {
    name: 'owner',
    inherits: ['admin'],
    permissions: ['tenant:settings:write', 'billing:write', 'tenant:delete'],
  },
};

const expandCache = new Map<string, Set<Permission>>();

export function expandRolePermissions(roleName: string): Set<Permission> {
  const cached = expandCache.get(roleName);
  if (cached) return cached;

  const role = ROLES[roleName];
  if (!role) return new Set();

  const out = new Set<Permission>(role.permissions);
  for (const parent of role.inherits ?? []) {
    for (const p of expandRolePermissions(parent)) out.add(p);
  }
  expandCache.set(roleName, out);
  return out;
}

/**
 * Check whether the given roles can perform `permission`.
 *
 * `:own` suffixed permissions match the unsuffixed permission *only* when
 * the resource owner equals the user. This lets us write `project:update:own`
 * on the role and check for `project:update` at the call site.
 */
export function can(
  roleNames: string[],
  permission: Permission,
  ctx?: PermissionContext,
): boolean {
  // Cross-tenant access is denied even with otherwise-sufficient roles —
  // a tenant admin doesn't get to read another tenant's resources just
  // because the role string says `project:read`.
  if (ctx?.resourceTenantId && ctx.tenantId !== ctx.resourceTenantId) {
    return false;
  }

  const granted = new Set<Permission>();
  for (const r of roleNames) for (const p of expandRolePermissions(r)) granted.add(p);

  if (granted.has(permission)) return true;

  const ownPerm = `${permission}:own`;
  if (granted.has(ownPerm) && ctx?.userId && ctx.userId === ctx.resourceOwnerId) {
    return true;
  }

  return false;
}

export function requirePermission(
  roles: string[],
  permission: Permission,
  ctx?: PermissionContext,
): void {
  if (!can(roles, permission, ctx)) {
    throw new PermissionDeniedError(permission, roles);
  }
}

export class PermissionDeniedError extends Error {
  constructor(
    public permission: Permission,
    public roles: string[],
  ) {
    super(`Permission denied: ${permission} (roles: ${roles.join(', ')})`);
    this.name = 'PermissionDeniedError';
  }
}
