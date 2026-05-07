# Scope: what's real, what's stubbed

This scaffold demonstrates the *architecture* of a multi-tenant SaaS
collaboration platform. It is not deployable to production as-is. This
document is honest about what's load-bearing vs. illustrative so reviewers
don't waste time looking for things that aren't there.

## Real

- Next.js 14 App Router with `[tenant]` segment + edge middleware enforcing
  tenant scope and session presence.
- Type-safe RBAC engine with permission inheritance and `:own` scoping.
  Tested. (lib/auth/rbac.ts)
- Operational Transformation primitives (`apply`, `transform`, `compose`)
  with convergence-property tests. (lib/realtime/ot.ts)
- LWW CRDT for scalar fields. (lib/realtime/crdt.ts)
- Redux Toolkit store with three custom middleware: permission gate, audit
  mirror, socket bridge. Tested. (store/middleware/)
- Tenant-isolation guards that throw `CrossTenantAccessError` on mismatch.
  Tested. (lib/tenant/isolation.ts)
- CSRF double-submit + HTML sanitization helpers, with constant-time
  comparison. Tested. (lib/utils/csrf.ts, lib/utils/sanitize.ts)
- Audit logger with pluggable sink. Tested. (lib/audit/logger.ts)
- Security headers (CSP, HSTS, X-Frame-Options, etc.) wired in
  `next.config.js` and verified by a Playwright spec.
- Virtualized projects table backed by `@tanstack/react-virtual`. Real DOM
  recycling, ~20 rows visible regardless of dataset size.
- React Query with sensible defaults (staleTime, retry policy that doesn't
  retry on 4xx).
- Storybook 8 with a11y addon and 11 components, multiple stories each.
- GitHub Actions CI: install → lint+typecheck → unit → build → storybook
  → Playwright. CodeQL on schedule. Dependabot.

## Stubbed

- **Authentication.** `lib/auth/session.ts` returns a hardcoded mock session.
  In production, swap for NextAuth/Auth.js or a custom JWT verifier — the
  rest of the app reads `Session` and doesn't care about the source.
- **WebSocket server.** `lib/realtime/socket.ts` connects to
  `process.env.NEXT_PUBLIC_REALTIME_URL` if set; otherwise falls back to a
  no-op client so the UI doesn't throw. Server is a separate Node service in
  the real architecture.
- **Database.** `app/api/projects/route.ts` uses an in-memory array. The
  `withTenantScope` and `assertTenantScope` helpers exist precisely because
  the production target is Postgres + RLS — see SECURITY.md for the policy
  template.
- **Deployment.** No CDK / Terraform / vercel.json. The Vercel deployment
  story is "click connect-repo"; the AWS story would be a separate
  infrastructure repo.
- **Component count.** Spec asked for 50+ components; this has 11. Adding
  the long tail (Avatar groups, breadcrumbs, popovers, command palette,
  date pickers, etc.) is mechanical. The patterns — forwardRef + variants +
  Storybook + a11y attrs — are demonstrated.
- **Test coverage.** Jest config sets an 80% threshold; the included tests
  cover the load-bearing modules but not all rendering surface area. CI
  enforces the threshold so it can't silently regress.
- **WCAG 2.1 AA.** Components use semantic HTML, ARIA where needed, and
  focus rings. A real audit (axe-core run + manual screen-reader pass)
  hasn't been done.
