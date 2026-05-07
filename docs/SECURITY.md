# Security

## RBAC

**Question: How did you implement role-based access control, and what
challenges did you face with complex permission hierarchies?**

Permissions are `resource:action` strings (`project:update`, `audit:read`).
The matrix lives in [`lib/auth/permissions.ts`](../lib/auth/permissions.ts)
as the cartesian product of `RESOURCES × ACTIONS`. Roles in
[`lib/auth/rbac.ts`](../lib/auth/rbac.ts) declare which permissions they
grant *and which roles they inherit from*.

```ts
const ROLES = {
  guest:   { permissions: ['project:read'] },
  member:  { inherits: ['guest'],   permissions: ['project:create', 'project:update:own'] },
  manager: { inherits: ['member'],  permissions: ['project:update', 'team:read'] },
  admin:   { inherits: ['manager'], permissions: ['project:delete', 'audit:read'] },
  owner:   { inherits: ['admin'],   permissions: ['tenant:settings:write', 'tenant:delete'] },
};
```

Two challenges and how we resolved them:

**Diamond inheritance.** When two parent roles converge, naive
left-to-right merging makes the order matter. We side-step this entirely
by making `permissions` a `Set<string>` after expansion, and memoising the
expansion per role name. There's no positional override — if you need one,
that's a hint your role tree is wrong.

**Resource-scoped permissions.** A `member` can update *their own*
projects but not others'. Encoding this as a separate role-per-resource
explodes combinatorially. Instead `:own` is a *suffix* on the permission
string. The `can()` function in `rbac.ts` checks the unsuffixed permission
first; on miss, it checks for `:own` and additionally requires
`ctx.userId === ctx.resourceOwnerId`. The call site stays clean:
`can(roles, 'project:update', { userId, tenantId, resourceOwnerId })`.

The hardest case in practice is **dynamic scopes that depend on resource
relationships** — e.g. a manager can update a project if they manage *any*
of the project's assignees. We don't try to encode that in the role tree.
Those checks become resource-specific predicates living next to the
resource, taking the user as input. RBAC stays declarative and small;
business-rule access logic lives where the business rules live.

A single source of truth on the client — the `usePermission` hook — drives
disabling buttons, hiding nav items, and validating mutations before they
hit the network. The same module runs in route handlers (the API
`POST /projects` checks `can(['member'], 'project:create', ctx)` before
inserting). Same code path, both sides — no silent client/server drift.

## XSS

Defence in depth, not a single line item:

- **CSP** (`next.config.js`). `default-src 'self'` plus tight per-directive
  allowances. The `'unsafe-inline'` script directive is necessary for
  Next.js's runtime hydration script and is the one compromise we accept;
  switching to nonced inline scripts is the next step (Next 14 supports
  it via middleware). Connect-src allows `wss:` and `https:` for the
  realtime channel and analytics, scoped further per-environment.
- **`X-Content-Type-Options: nosniff`** + **`X-Frame-Options: DENY`** kill
  MIME-sniffing and clickjacking respectively.
- **HTML escaping** at every render path. React does this for text; the
  one place it doesn't — `dangerouslySetInnerHTML` — is wrapped behind
  `sanitizeUserContent` ([`lib/utils/sanitize.ts`](../lib/utils/sanitize.ts))
  which strips tags and HTML-escapes. For real rich text, swap in
  DOMPurify with an explicit tag/attribute allowlist.
- **Storage of secrets**. No tokens in localStorage. Auth lives in
  HttpOnly + SameSite=Lax + Secure cookies. The CSRF token is the *only*
  cookie that's readable from JS, by design.

## CSRF

Double-submit-cookie pattern in [`lib/utils/csrf.ts`](../lib/utils/csrf.ts):

1. On login, server sets two cookies: `session` (HttpOnly) and `csrf` (not
   HttpOnly).
2. Client reads `csrf` from `document.cookie` and sends it back as the
   `X-CSRF-Token` header on every state-changing request.
3. Server compares header vs. cookie using **constant-time comparison**
   (a XOR-fold loop, not `===`, to avoid timing oracles).

This is layered with `SameSite=Lax` cookies which already block most
cross-origin POSTs. The double-submit token is the safety net for
attacks that bypass SameSite (e.g., subdomain takeover scenarios).

## Tenant isolation (RLS template)

Three layers (see [ARCHITECTURE.md](ARCHITECTURE.md#multi-tenancy)). The
production database template:

```sql
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON projects
  USING (tenant_id::text = current_setting('app.tenant_id'));
CREATE POLICY tenant_isolation_write ON projects
  FOR INSERT WITH CHECK (tenant_id::text = current_setting('app.tenant_id'));
```

A connection-pool middleware sets `app.tenant_id` once per request from
the trusted `x-tenant-id` header (which only the edge middleware can
populate). Any query — even one missing `WHERE tenant_id` — is bound by
the policy.

## Audit logging

Every mutation flows through [`lib/audit/logger.ts`](../lib/audit/logger.ts).
The Redux `auditMiddleware` mirrors client actions; route handlers call
`audit()` directly. The default sink is in-memory; production swaps it for
Kinesis or CloudWatch via `setAuditSink(...)`.

The audit record carries `before`/`after` for diffable changes, plus
`actorId`, `tenantId`, `ip`, `userAgent`. It's tamper-evident only insofar
as the sink is — a real deployment chains records with a hash like
`sha256(prev_id || event_payload)` so silent in-place edits are detectable.
That's a sink-level concern; the application code stays unchanged.

## Threat model snapshot

| Threat                            | Mitigation                                    |
| --------------------------------- | --------------------------------------------- |
| XSS via stored content            | React escaping + `sanitizeUserContent` + CSP  |
| CSRF on state-changing endpoints  | SameSite=Lax + double-submit token            |
| Cross-tenant data leak            | Edge middleware + RLS + `assertTenantScope`   |
| Session theft                     | HttpOnly + Secure + Lax + 24h sliding expiry  |
| Privilege escalation              | Server-side `can()` check, never trust client |
| Clickjacking                      | `X-Frame-Options: DENY` + `frame-ancestors`   |
| Supply-chain attack on deps       | Dependabot weekly + CodeQL scheduled scan     |
| Replay of audit events            | Hash-chained records (sink-level)             |

## Things we did NOT do (yet)

- **Subresource Integrity** on third-party scripts — we don't load any.
- **Trusted Types** — would harden against DOM XSS but requires Next.js
  to opt-in via headers, and we haven't audited every dependency for
  compatibility.
- **Penetration test.** Self-explanatory.
