/**
 * Resource × Action permission matrix.
 *
 * The matrix is the source of truth for what permission strings exist;
 * lib/auth/rbac.ts assigns those strings to roles. Keeping them separate lets
 * us add a new resource without touching role definitions, and vice versa.
 */

export const RESOURCES = [
  'project',
  'task',
  'comment',
  'team',
  'analytics',
  'billing',
  'audit',
  'tenant',
] as const;

export const ACTIONS = ['read', 'create', 'update', 'delete', 'export'] as const;

export type Resource = (typeof RESOURCES)[number];
export type Action = (typeof ACTIONS)[number];

export function permission(resource: Resource, action: Action, scope?: 'own'): string {
  return scope ? `${resource}:${action}:${scope}` : `${resource}:${action}`;
}

/**
 * The full matrix as a flat list — useful for admin UIs and audit reports.
 */
export function allPermissions(): string[] {
  const out: string[] = [];
  for (const r of RESOURCES) for (const a of ACTIONS) out.push(permission(r, a));
  return out;
}
