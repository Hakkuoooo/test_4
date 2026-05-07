# Performance

**Question: Describe your performance optimization strategy. What were the
bottlenecks, and how did you address them?**

The honest answer: the bottlenecks live in patterns, not in any one line of
code. Most performance work is *removing* things rather than adding them.

## Targets

| Metric                  | Budget   | How enforced                              |
| ----------------------- | -------- | ----------------------------------------- |
| LCP (initial load)      | < 2.0s   | RSC by default, Lighthouse CI (TODO)      |
| INP (interaction)       | < 200ms  | Manual perf review on PRs touching events |
| Animation               | 60fps    | `transform`/`opacity` only, no layout     |
| JS bundle (route)       | < 180KB  | `next build --analyze` thresholds         |
| Time to first byte      | < 200ms  | Edge middleware, regional Vercel deploys  |

## What was hard

### 1. Initial-render JS payload

The default Next.js setup ships React + every dependency reachable from
the page tree. Three moves keep us under budget:

- **Server Components by default.** Pages and layouts render on the
  server unless they need client-only APIs. Only leaves like
  `ProjectsTable` (uses `useQuery`, virtual scroller) and `CollabEditor`
  (uses local state + DOM) are `'use client'`.
- **`optimizePackageImports`** in `next.config.js` for Recharts and Redux
  Toolkit — bundlers can tree-shake the entrypoints but only if you tell
  them which barrel files to look at. Without this, importing one
  Recharts component pulls in all of Recharts.
- **Route-level code splitting** — every `[tenant]/<feature>/page.tsx`
  is its own chunk. The dashboard doesn't pay for the analytics
  dependencies until the user navigates there.

### 2. Lists with thousands of rows

The projects list is the visible bottleneck — a customer with 10k
projects renders 10k DOM rows and the browser melts. The ProjectsTable
uses `@tanstack/react-virtual`:

- Estimates row height (`48px`).
- Renders only the rows in the viewport plus an `overscan: 8` buffer.
- Recycles `position: absolute` slots as the user scrolls.

Net result: ~20 rows in the DOM regardless of dataset size. Scroll stays
at 60fps because each frame paints a constant amount.

The trade-off: estimating heights wrong causes scrollbar drift. The
projects table uses fixed-height rows specifically to avoid this. For
chat-style feeds with variable heights, the next move is
`measureElement` + ResizeObserver, paid for by extra reflow on resize.

### 3. Optimistic updates without flicker

The naive optimistic pattern (replace canonical fields immediately, then
maybe roll back on error) flickers when the server returns a slightly
different shape. We separate **canonical** from **pending** in the
projects slice: the optimistic value lives in `pendingChange`, the UI
prefers it when present, and rollback is a one-liner that nulls it. The
canonical fields never flicker.

### 4. React Query defaults

- `staleTime: 30s` — the dashboard doesn't need every component to
  refetch on every mount; it's a known-quiet window.
- `refetchOnWindowFocus: false` — we'd rather rely on the realtime
  channel for live data than pay for a full refetch when a user
  cmd-tabs back.
- `retry` skips 4xx — a 401/403/422 isn't going to magically pass on
  retry, and silent retries on a forbidden write make audit trails
  confusing.

### 5. Realtime updates without re-renders

Naive socket→Redux flow re-renders every component subscribed to the
slice on every event. Two moves:

- **Normalize presence by `resourceId`**. Components on a project page
  select `state.collab.presence[resourceId]`, which only changes when
  *that room* updates. Other tabs/views re-render zero times.
- **Selectors stay narrow**. `usePresence(resourceId)` returns a
  filtered/derived array via `useMemo`; the upstream `useAppSelector`
  watches the smallest shape the hook needs.

For very chatty channels (think 30 cursor updates/sec/user), the next
optimization is to *throttle inside the middleware* — coalesce cursor
events into a single 50ms tick before dispatching. We haven't needed it
yet at this scale.

### 6. Animations

`Modal.tsx` and `Toast.tsx` animate via `transform` + `opacity` only
(`animate-fade-in`, `animate-slide-up` in Tailwind). These are
compositor-only — the browser doesn't do layout or paint each frame.
Animating `top`/`left`/`height` would force layout and tank framerate
on lower-end devices. The keyframes are defined once in `tailwind.config.ts`
and reused.

## What we'd do next

- **Lighthouse CI** in the GitHub Actions matrix with budgets per route.
  Currently the targets are aspirational, not enforced.
- **Bundle-size assertions** via `@next/bundle-analyzer` + a script that
  fails the build if any route exceeds 200KB gzipped.
- **Server Component prefetching** of the dashboard's metric cards
  (currently they're hardcoded; in production they'd be `await`-ed in
  the RSC).
- **Partial Prerendering** (Next 14 experimental) for the marketing
  shell + dynamic content split — the `/login` and `/` pages are
  static-shell candidates.
- **Real User Monitoring**. Vercel ships Web Vitals; pipe to a
  ClickHouse / Snowflake table and alert on regressions.
