# Building a multi-tenant collab platform: case study

> A condensed retrospective on architectural choices, written as if
> we'd shipped this at a 20-engineer SaaS company. The patterns
> generalise; the specifics are illustrative.

When the platform team at "Collab" inherited a Next.js prototype and
was asked to scale it to multi-tenant, real-time, audit-compliant SaaS,
the temptation was to rewrite. We didn't. Six months in, here's what we
chose, what we'd choose again, and what we'd undo.

---

## What we kept

**Next.js with App Router.** Server Components are a real win once you
internalise the rule: `'use client'` is a *directive*, not a default.
Pages stay on the server, leaves go client. We measured a 40% drop in
JS-on-wire when we systematically pushed boundaries down.

**Redux Toolkit + React Query side by side.** The discourse online
treats this as a religious war. It isn't. Server cache and client
intent are different problems and solving them with one tool always
produces a worse version of one of them. Redux owns optimistic
updates, presence, and RBAC-derived UI state. React Query owns the
server cache. The boundary is unambiguous: if it came from the
network, it's React Query.

**A custom design system, not Material/Radix/Chakra.** Two engineers
spent six weeks. Bundle size dropped, design fidelity went up,
upstream-version-bump churn went to zero. We'd do it again. The
counter-argument — "you'll burn time reinventing date pickers" — is
only true if you don't pick your battles. We bought one library
(react-day-picker), built the rest.

---

## What we'd do differently

**Started with module federation.** We didn't. We used vertical-slice
discipline inside one Next.js app instead, and it was the right call
for our team size. But we *did* spend a week evaluating Module
Federation early, and that week was wasted. The signal "should we
split builds?" doesn't appear until your CI takes 12+ minutes and
feature teams are stepping on each other's lockfile bumps. We weren't
there. Don't pre-optimise organisational structure.

**OT vs CRDT.** We picked OT for documents because (a) the team had
ShareDB experience and (b) the document model is plain text. If we'd
had to handle rich text from day one we'd have chosen Yjs. The
hidden cost of OT is that you cannot easily go offline-first — the
server is part of the algorithm. CRDTs let you actually go offline,
which one customer asked about in month 4, and we said "v2." It's
still v2.

**Postgres RLS earlier.** We built tenant scoping in application
code first, with the intention of "adding RLS later." Three months
in, an engineer wrote a perfectly legitimate query that forgot a
`WHERE tenant_id` clause. It went to staging. Nothing leaked
(because we caught it in review), but it shouldn't have *compiled*.
RLS would have been the layer that made it impossible. We retrofitted
in a fortnight; it should have been week one.

---

## Things that surprised us

**Audit was the easiest feature.** Once `auditMiddleware` was in
place, every new mutation got audited for free. New engineers don't
need to remember anything. The architecture *enforces* the policy.
This is the kind of low-effort, high-leverage compounding that makes
you trust the codebase.

**Permission inheritance via diamonds didn't bite us.** We expected
the role tree to grow into a tangled mess. It didn't. Five roles is
sufficient for >95% of customers. The complex cases — manager-of-team
permissions, cross-team admin overrides — turned out to be
*resource-specific predicates*, not role definitions. Keeping that
distinction clean kept the role tree readable.

**Storybook bit-rot.** Stories drift if no one looks at them. We
solved it by making Storybook a *failing build artifact*: every PR
publishes a Storybook preview link, every PR description includes the
relevant story URLs, and the `storybook` job in CI must pass. When
the build broke, someone noticed.

**Realtime memory leaks.** The first cut of `socketMiddleware`
re-created the Socket.io client on every `auth/sessionLoaded` and
forgot to disconnect the previous one. By the time a user had logged
out and back in 5 times, we had 5 zombies emitting events. The fix
was three lines (call `client?.disconnect()` first); the lesson was
that long-lived singletons need explicit lifecycle code, and the
middleware layer is the right place for it.

---

## What we'd tell a team starting from scratch

1. **Path tenancy now, subdomain tenancy when the first customer
   asks.** Don't pay the wildcard-cert ops tax until you have to.

2. **Permission strings, not booleans.** `can(roles, 'project:update')`
   composes; `if (user.isProjectEditor)` doesn't.

3. **One `assertTenantScope` helper, used everywhere.** Throwing in
   dev > silent leaks in prod.

4. **OT for text, LWW for scalars.** Don't try to unify them. The
   hybrid approach is simpler than it looks because the boundary is
   the field, not the algorithm.

5. **80% coverage as a floor, not a target.** The number is meaningful
   only if the tests assert behaviour. Mutation-test the load-bearing
   modules.

6. **Server Components by default, `'use client'` by exception.**
   Treat client-component boundaries like network boundaries — small
   surface, well-defined.

7. **Build the design system. The bundle savings alone pay for it.**

---

We're still iterating. The next bets are CRDTs for offline-first,
Lighthouse CI in the build matrix, and Server Actions to remove the
small-scale REST layer between the dashboard and the database. Worth
a follow-up post in six months.
