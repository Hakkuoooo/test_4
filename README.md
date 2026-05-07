# Collab SaaS — multi-tenant collaboration platform

Architectural scaffold for a multi-tenant SaaS app: Next.js 14 (App Router) +
TypeScript + Redux Toolkit + React Query + Socket.io + Storybook.

This repo is a **credible architecture demo**, not a shippable product. It
shows how the pieces fit together: tenant routing, RBAC, OT, optimistic
updates, virtualization, security headers, audit logging, CI. Production
deployment, real auth, real WebSocket server, and full WCAG audits are
deliberately out of scope — see [docs/SCOPE.md](docs/SCOPE.md).

## Stack

| Layer            | Choice                                  |
| ---------------- | --------------------------------------- |
| Framework        | Next.js 14 (App Router, RSC)            |
| Language         | TypeScript (strict)                     |
| State            | Redux Toolkit + React Query             |
| Realtime         | Socket.io client (server is external)   |
| Conflict resolve | Operational Transformation + LWW CRDT   |
| Styling          | Tailwind CSS                            |
| Components       | In-house design system + Storybook 8    |
| Charts           | Recharts                                |
| Virtualization   | @tanstack/react-virtual                 |
| Testing          | Jest + RTL + Playwright                 |
| CI               | GitHub Actions (lint, test, build, e2e) |

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
npm run storybook    # http://localhost:6006
npm run test         # unit
npm run test:e2e     # Playwright (boots dev server)
```

The app comes with three demo workspaces (`/acme`, `/globex`, `/initech`)
that demonstrate tenant routing.

## Layout

```
app/                # Next.js routes; [tenant] segment owns the workspace shell
  api/              # Route handlers (projects, analytics, audit, health)
components/
  ui/               # Design system primitives (Button, Modal, Table…)
  dashboard/        # Domain components (charts, virtualized table)
  collab/           # Realtime UI (PresenceBar, CollabEditor)
hooks/              # usePermission, useTenant, usePresence, useOptimistic, …
lib/
  auth/             # RBAC + permission matrix + session
  tenant/           # Tenant context + isolation guards
  realtime/         # Socket.io client, OT, LWW CRDT
  audit/            # Append-only audit logger
  utils/            # CSRF, sanitization, cn()
store/              # Redux Toolkit slices + middleware
tests/
  unit/             # Jest
  e2e/              # Playwright
docs/               # Architecture, security, performance, testing, blog post
.github/workflows/  # CI + CodeQL
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — multi-tenancy, micro-frontends, state
- [Security](docs/SECURITY.md) — XSS, CSRF, CSP, RLS, audit
- [Performance](docs/PERFORMANCE.md) — bottlenecks, mitigation, budgets
- [Testing](docs/TESTING.md) — pyramid, coverage philosophy
- [Blog post](docs/BLOG_POST.md) — case study / lessons learned
- [Scope](docs/SCOPE.md) — what's real, what's stubbed
