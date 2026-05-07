import { NextResponse, type NextRequest } from 'next/server';
import { resolveTenantBySlug } from './lib/tenant/context';
import { getSessionFromToken } from './lib/auth/session';

/**
 * Edge middleware: tenant resolution + session enforcement.
 *
 * Runs before every page render. Bounces unauthenticated users to /login,
 * enforces that the user has access to the requested tenant slug, and
 * propagates `x-tenant-id` and `x-user-id` to downstream handlers via
 * request headers (cheaper than re-parsing cookies in every server component).
 */

const PUBLIC_PATHS = new Set(['/', '/login', '/signup']);

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/health).*)'],
};

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.next();

  const token = req.cookies.get('session')?.value;
  const session = getSessionFromToken(token);
  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  const segments = pathname.split('/').filter(Boolean);
  const tenantSlug = segments[0];
  const tenant = resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    const url = req.nextUrl.clone();
    url.pathname = `/${session.tenantId.replace(/^t_/, '')}/dashboard`;
    return NextResponse.redirect(url);
  }
  if (tenant.id !== session.tenantId && !pathname.startsWith('/admin')) {
    return new NextResponse('Cross-tenant access denied', { status: 403 });
  }

  const headers = new Headers(req.headers);
  headers.set('x-tenant-id', tenant.id);
  headers.set('x-user-id', session.userId);
  return NextResponse.next({ request: { headers } });
}
