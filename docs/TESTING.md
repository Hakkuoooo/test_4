# Testing

**Question: Walk through your testing strategy. How did you achieve high
coverage while maintaining reasonable test maintenance?**

## Pyramid

```
    ╱╲     E2E (Playwright) — small, broad, slow
   ╱──╲    Integration (RTL + jsdom) — medium
  ╱────╲   Unit (Jest) — many, fast, narrow
```

The pyramid is conventional, but the *ratio* is the interesting part.
Anti-pattern teams write 1 unit test per file, then panic about
realism and pile on E2E tests until CI takes 40 minutes. We invert the
panic by being explicit about what each layer is *for*.

## What gets tested where

| Layer       | What                                      | What NOT                          |
| ----------- | ----------------------------------------- | --------------------------------- |
| Unit        | Pure logic in `lib/`, hooks, slices       | Component visuals                 |
| Integration | A component + its real children + RTL     | The full app rendered             |
| E2E         | A handful of golden-path user journeys    | Every error state                 |

Concretely:

- `lib/auth/rbac.ts`, `lib/realtime/ot.ts`, `lib/utils/csrf.ts` — these
  are the load-bearing modules. They get extensive unit tests with
  property-style cases (the OT *convergence property*: applying b then a'
  equals a then b'). If any of these regress, prod is broken; if a test
  here is slow or flaky, the test is wrong, not the code.
- `store/middleware/permissionMiddleware.ts` — tested as an integration
  unit: a real Redux store, real reducers, real middleware. The
  assertion is on observable store state after dispatch, not on the
  middleware internals.
- `components/ui/Button.tsx` — minimal RTL test for `aria-busy`,
  click-disabled-while-loading, rendering children. We don't snapshot
  the markup; that's what Storybook visual regression is for, and
  snapshots in jsdom mostly catch class-name churn.
- E2E (`tests/e2e/`) is two specs: the home page lists workspaces and
  the security headers are present. Adding an E2E test should require
  justification — the rule of thumb is "would a unit test make me
  happier?" If yes, write the unit test.

## Coverage philosophy

Coverage threshold in `jest.config.js` is **80% lines / 70% branches** for
`lib/`, `hooks/`, `store/`, `components/`. Stories (`*.stories.tsx`) and
type definitions are excluded.

Coverage is necessary but not sufficient — 100% coverage with all-`expect(true).toBe(true)`
tests is worse than 60% with meaningful assertions. The number is a
floor, not a goal. We track it because regression in coverage is usually
a regression in *care*, even if individual tests pass.

What we *don't* do:

- **Test the framework.** No tests asserting that `useState` returns a
  pair, or that React renders JSX.
- **Test private internals.** If you're tempted to export a helper
  *just for the test*, the helper probably belongs in its own module.
- **Mock our own code.** A test of `auditMiddleware` uses the real
  audit logger with an in-memory sink, not a jest.fn() that pretends to
  be the logger. This catches contract drift the lazy way.

## Maintainability moves

- **Co-located stories** make manual visual regression cheap — a
  designer in Storybook sees what changed without checking out the
  branch.
- **Test data factories.** Every test that needs a `Session` calls
  the same builder. When `Session` grows a field, one factory
  changes; no test does.
- **No `beforeEach` global state.** Each test is self-contained;
  `beforeAll` is reserved for genuinely expensive setup. State
  pollution between tests is the single most common cause of "this
  test is flaky" reports.

## What's missing in this scaffold

Honest list:

- **Visual regression** (Chromatic / Percy on Storybook). Cheap to add,
  worth it once the design system has paying users.
- **Accessibility tests** beyond the Storybook a11y addon — running
  `axe` in the integration tests would catch ARIA bugs that the addon
  misses on dynamic states.
- **Performance regressions** — Lighthouse CI in the build matrix.
- **Contract tests** between client and server route handlers. Right
  now both sides import the same Zod schema (`CreateSchema` in
  `app/api/projects/route.ts`); when the schemas live in different
  repos, contract tests via Pact become real value.
- **Mutation testing** on the RBAC and OT modules. Stryker on those two
  files would tell us whether the tests *actually* exercise the code or
  just bumble through it.
