/**
 * Tenant context resolution.
 *
 * Tenancy is path-scoped (`/[tenant]/...`) rather than subdomain-scoped to
 * avoid wildcard-cert ops in this scaffold. Production deployments often
 * prefer subdomain isolation for cookie scoping; switching is a matter of
 * changing `resolveTenantFromRequest` and the App Router segment.
 */

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  plan: 'free' | 'team' | 'enterprise';
  region: 'us-east' | 'eu-west' | 'ap-south';
}

const MOCK_TENANTS: Record<string, Tenant> = {
  acme: { id: 't_acme', slug: 'acme', name: 'Acme Co', plan: 'enterprise', region: 'us-east' },
  globex: { id: 't_globex', slug: 'globex', name: 'Globex', plan: 'team', region: 'eu-west' },
  initech: { id: 't_initech', slug: 'initech', name: 'Initech', plan: 'free', region: 'ap-south' },
};

export function resolveTenantBySlug(slug: string | undefined): Tenant | null {
  if (!slug) return null;
  return MOCK_TENANTS[slug] ?? null;
}

export function resolveTenantFromPath(pathname: string): Tenant | null {
  const segments = pathname.split('/').filter(Boolean);
  return resolveTenantBySlug(segments[0]);
}

export function listTenants(): Tenant[] {
  return Object.values(MOCK_TENANTS);
}
