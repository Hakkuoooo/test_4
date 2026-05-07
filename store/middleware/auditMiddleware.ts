import type { Middleware } from '@reduxjs/toolkit';
import { audit } from '@/lib/audit/logger';

/**
 * Mirrors mutating actions to the audit log. Action types matching
 * `slice/verb` where verb starts with a write-ish prefix get logged with
 * actor/tenant pulled from current state.
 */
const WRITE_VERB = /\/(create|update|delete|set|loaded|confirmed|advanced)\b/i;

export const auditMiddleware: Middleware = (storeApi) => (next) => (action) => {
  const result = next(action);
  const a = action as { type: string; payload?: unknown };

  if (typeof a.type !== 'string' || !WRITE_VERB.test(a.type)) return result;

  const state = storeApi.getState() as {
    auth?: { session?: { userId?: string; tenantId?: string } };
  };
  const session = state.auth?.session;
  if (!session?.userId || !session?.tenantId) return result;

  // fire-and-forget; audit failures must not break user actions
  void audit({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: a.type,
    resource: { type: a.type.split('/')[0], id: extractId(a.payload) ?? 'unknown' },
    after: a.payload,
  }).catch(() => {});

  return result;
};

function extractId(payload: unknown): string | undefined {
  if (payload && typeof payload === 'object' && 'id' in payload) {
    const id = (payload as { id: unknown }).id;
    return typeof id === 'string' ? id : undefined;
  }
  return undefined;
}
