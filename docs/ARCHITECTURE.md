# Architecture

## Multi-tenancy

**Question: How did you structure your application to support multi-tenancy,
and what data isolation strategies did you implement?**

### Routing

Tenancy is path-scoped: every authenticated route lives under
`app/[tenant]/...`. The alternative — subdomain isolation
(`acme.app.example.com`) — gives stronger cookie-scoping properties but adds
ops overhead (wildcard certs, DNS automation, CORS gymnastics for the
control plane). For a 20-engineer team that wants to ship, path scoping wins
on simplicity and we revisit if a customer asks for vanity domains.

The `[tenant]` segment is enforced in three layers:

1. **Edge middleware** ([middleware.ts](../middleware.ts)). Runs before
   every render. Resolves the slug to a tenant, checks the session's
   `tenantId` matches, and injects `x-tenant-id` and `x-user-id` headers
   for downstream handlers. A mismatch returns 403 immediately — no page
   code runs.
2. **Server route handlers** ([app/api/projects/route.ts](../app/api/projects/route.ts)).
   Read `x-tenant-id` from the (trusted) middleware-injected header and
   filter every query by it. Belt-and-suspenders alongside the database
   layer.
3. **Database (production target).** Postgres Row-Level Security with
   policies of the form `USING (tenant_id = current_setting('app.tenant_id'))`.
   The connection sets `app.tenant_id` once per request from the same
   trusted header. If a developer forgets a `WHERE tenant_id = ?`, RLS
   still blocks the leak. (See [SECURITY.md](SECURITY.md) for the policy
   template.)

### Data model

Every tenant-owned entity (`Project`, `Task`, `Comment`, `AuditEvent`,
`Membership`) has a non-nullable `tenant_id` column with a foreign key to
`tenants(id)`. Foreign keys to other entities are *composite* on
`(id, tenant_id)` so a malicious payload can't reference a row in another
tenant by guessing a UUID.

In the codebase, [`lib/tenant/isolation.ts`](../lib/tenant/isolation.ts)
provides `assertTenantScope(expected, resource)` and `withTenantScope(...)`.
Use them as guard rails: when an engineer wires a new repository function,
the helper makes "forgot the WHERE clause" a thrown exception in dev rather
than a silent cross-tenant leak in prod.

### Tenant context in client code

Redux holds the active tenant in `tenant.current` (set on layout mount via
[`TenantBootstrap`](../app/[tenant]/TenantBootstrap.tsx)). The
`useTenant()` and `useTenantId()` hooks expose it to components. Switching
tenants navigates to the new path — no in-place tenant swap, because that
invalidates every cached query in React Query and we'd rather pay one
hard reload than chase subtle stale-data bugs.

## State management

Three coexisting state systems, each handling what it's good at:

- **Redux Toolkit** — durable client state that needs cross-component
  coordination: session, active tenant, presence, pending optimistic
  updates. Custom middleware (audit, permissions, socket) lives here.
- **React Query** — server cache. Anything that goes over the wire and can
  become stale: projects, analytics points, audit events.
- **Local component state** — UI ephemera (modal open, filter input).

The split avoids the classic "Redux for everything" trap where every
fetched list becomes its own slice with manual loading/error/staleness
flags. React Query owns request lifecycle; Redux owns *intent* (optimistic
edits, presence, RBAC-derived UI state).

## Custom Redux middleware

Three middlewares stack in order and demonstrate the pattern:

1. **`permissionMiddleware`** ([store/middleware/permissionMiddleware.ts](../store/middleware/permissionMiddleware.ts)).
   Maps action types to permission strings and short-circuits dispatches
   the user can't perform, emitting `auth/permissionDenied` instead. UI
   listens for that action and shows a toast.
2. **`auditMiddleware`** ([store/middleware/auditMiddleware.ts](../store/middleware/auditMiddleware.ts)).
   Mirrors any write-shaped action to the audit log. Server actions are
   audited at the API boundary, but client mutations also flow through
   here for end-to-end traceability.
3. **`socketMiddleware`** ([store/middleware/socketMiddleware.ts](../store/middleware/socketMiddleware.ts)).
   Owns the Socket.io client lifecycle. Connects when `auth/sessionLoaded`
   fires, disconnects on logout. Bridges incoming `presence` and `op`
   events into store actions so React components subscribe through the
   normal selector path.

## Micro-frontend story

We're not running independently deployed bundles — Module Federation
overhead isn't worth it at 20 engineers. Instead we apply *micro-frontend
discipline* inside one Next.js app:

- **Vertical slices** under `app/[tenant]/<feature>/` own their pages,
  domain components, and route handlers.
- **Shared kernel** is the `components/ui` design system + `hooks/` +
  `lib/`. These are boring, well-documented, and rarely change.
- **Boundary rules**: a feature folder may import from `components/ui`,
  `hooks`, `lib`, but **not** from another feature folder. Enforced by
  ESLint `no-restricted-imports` (the rule isn't wired in this scaffold;
  it would land alongside the second feature team).

If the team scales past ~50 engineers and feature-team build times become a
problem, the next step is splitting into Turborepo packages with isolated
test/typecheck and remote caching — still one deploy, but parallelizable
locally and in CI.

## Component library + Storybook

`components/ui` exports a flat surface with a strict convention:

- `forwardRef` for anything that wraps a focusable element.
- Variants via discriminated string unions (`primary | secondary | ghost`)
  not boolean flags (`isPrimary && isSecondary` is unrepresentable).
- All interactive components carry `aria-*` attributes by default and
  honour reduced-motion. (One real audit, not yet done — see SCOPE.md.)
- Every primitive ships a `*.stories.tsx` co-located. Storybook 8 with the
  `a11y` addon catches contrast and ARIA misuse on PRs.

The trade-off: building from scratch instead of using Radix/MUI costs
weeks initially but pays off long-term in (a) bundle size, (b) design
flexibility, (c) zero version-bump churn from upstream. For a *startup*
this is usually the wrong call; for a 20-engineer team that intends to
ship a polished product, it's defensible.
