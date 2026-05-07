/**
 * Session shape and helpers. In production this would wrap NextAuth/Auth.js
 * or a custom JWT verifier — here it's a typed contract plus a stub reader
 * so the rest of the app can be wired up without picking a provider.
 */

export interface Session {
  userId: string;
  email: string;
  displayName: string;
  tenantId: string;
  roles: string[];
  expiresAt: number;
}

const MOCK_SESSIONS: Record<string, Session> = {
  'demo-user': {
    userId: 'demo-user',
    email: 'demo@example.com',
    displayName: 'Demo User',
    tenantId: 'acme',
    roles: ['admin'],
    expiresAt: Date.now() + 1000 * 60 * 60 * 24,
  },
};

export function getSessionFromToken(token: string | undefined): Session | null {
  if (!token) return null;
  const session = MOCK_SESSIONS[token];
  if (!session) return null;
  if (session.expiresAt < Date.now()) return null;
  return session;
}

export function isSessionValid(session: Session | null): session is Session {
  return session !== null && session.expiresAt > Date.now();
}
