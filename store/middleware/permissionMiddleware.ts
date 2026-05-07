import type { Middleware } from '@reduxjs/toolkit';
import { can, PermissionDeniedError } from '@/lib/auth/rbac';

/**
 * Action-level permission gate.
 *
 * Slices declare the permission an action requires by namespacing the type:
 * `projects/projectUpdate` -> needs `project:update`. The middleware blocks
 * the dispatch and surfaces a `permissionDenied` action that UI listeners
 * can react to (toast, modal, etc.) without each slice re-implementing it.
 */

const ACTION_TO_PERMISSION: Record<string, string> = {
  'projects/projectUpdateOptimistic': 'project:update',
  'projects/projectUpdateConfirmed': 'project:update',
  'projects/projectsLoaded': 'project:read',
};

export const permissionMiddleware: Middleware = (storeApi) => (next) => (action) => {
  const a = action as { type: string; payload?: unknown };
  const required = ACTION_TO_PERMISSION[a.type];
  if (!required) return next(action);

  const state = storeApi.getState() as {
    auth?: { session?: { userId?: string; tenantId?: string; roles?: string[] } };
  };
  const session = state.auth?.session;
  if (!session?.roles || !session.userId || !session.tenantId) {
    return next({ type: 'auth/permissionDenied', payload: { required, action: a.type } });
  }

  if (!can(session.roles, required, { userId: session.userId, tenantId: session.tenantId })) {
    if (process.env.NODE_ENV !== 'production') {
      // surface the denial loudly in dev so contributors notice missing role wiring
      console.warn(new PermissionDeniedError(required, session.roles));
    }
    return next({ type: 'auth/permissionDenied', payload: { required, action: a.type } });
  }

  return next(action);
};
