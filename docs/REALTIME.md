# Realtime collaboration

**Question: Explain your approach to real-time collaboration. How did you
handle conflict resolution and maintain data consistency?**

## Two collaboration modes, two algorithms

Most "realtime" features in collaboration apps fall into two buckets, and
shoving both through one algorithm produces unhappy compromises.

### Text-shaped data → Operational Transformation

Project notes, comments, document bodies. Multiple users typing into the
same string. Concurrent inserts at character positions need to *preserve
intent* — if Alice inserts `!` at position 5 and Bob simultaneously
inserts `?` at position 11, both should land in the right place after
both clients catch up.

[`lib/realtime/ot.ts`](../lib/realtime/ot.ts) implements the standard OT
primitives:

- `apply(doc, ops)` — execute a sequence on a document.
- `transform(a, b, priority)` — given concurrent ops `a` and `b` based
  on the same version, return `a'` such that `apply(apply(doc, b), a')`
  equals `apply(apply(doc, a), b')`. The `priority` argument breaks
  insert/insert ties — typically the site/client ID, lex-compared.
- `compose(a, b)` — fold two sequential ops into one for transmission.

The convergence property is tested directly in
[`tests/unit/ot.test.ts`](../tests/unit/ot.test.ts): for sample concurrent
ops, both apply orders produce the same result.

### Scalar fields → LWW CRDT

Project title, status, due date, priority. Concurrent edits don't have
"intent to preserve" — if Alice changes the title to "Q4 plan" and Bob
simultaneously changes it to "Q4 strategy", one of them wins, the other
gets toasted to retry.

[`lib/realtime/crdt.ts`](../lib/realtime/crdt.ts) is a tiny LWW register:

```ts
{ value, timestamp, authorId }
```

Higher timestamp wins; ties broken by `authorId` lex order so the result
is deterministic. The merge function is associative, commutative,
idempotent — no transform needed, all ordering is fine.

The trade-off: LWW silently drops one edit. We mitigate UX-side: the
client that loses gets a toast saying "Bob updated this 0.4s ago — your
change wasn't saved" so they don't lose work.

## Server architecture (target, not in this repo)

The Next.js app is the *control plane* and document store. The realtime
service is a separate Node process running Socket.io with one room per
resource (`project:p_123`, `comment:c_456`).

```
client ──ws──> realtime-svc ──redis-pubsub──> realtime-svc ──ws──> client
                    │                              │
                    └─────write-through────────────┘
                              │
                          postgres
                       (canonical state)
```

Key properties:

- **Stateless realtime nodes.** Any node can serve any room; Redis
  pub/sub fans out across nodes. Adding capacity is `kubectl scale`,
  not careful sharding.
- **Postgres is the source of truth.** Realtime nodes write through; if
  the realtime fleet drops every connection, no data is lost.
- **Per-tenant rate limits** at the realtime ingress. One noisy
  customer can't degrade another's experience.

This scaffold ships a minimal client wrapper
([`lib/realtime/socket.ts`](../lib/realtime/socket.ts)) with a
`NoopRealtimeClient` fallback so the UI doesn't throw when the server
isn't running. The Redux `socketMiddleware` owns the connection
lifecycle. The PresenceBar synthesizes a couple of "remote" users in dev
so the UI surface is visible without a backend.

## Optimistic updates + conflict reconciliation

Three flow paths for a project title edit:

1. **User types.** `projectUpdateOptimistic` action; the UI shows the
   new title immediately via `pendingChange`.
2. **Server confirms.** REST mutation succeeds; `projectUpdateConfirmed`
   replaces canonical fields, clears `pendingChange`. Server-side broadcast
   fans the new state to other clients.
3. **Server rejects** (validation, permission, conflict).
   `projectUpdateRolledBack` clears `pendingChange`. Toast surfaces the
   error.

If a *concurrent* update arrives over the realtime channel while a
client has a pending change, the client compares `version` numbers:

- Server version > local pending base version → reconcile by re-applying
  the pending op via `transform()`. (For text fields.)
- Field-level concurrent edit → LWW resolves; if the client lost, the
  toast tells them so they can decide whether to redo.

This is the core of why we maintain `version` numbers per resource even
for non-text fields: it tells reconciliation which path to take without
having to introspect the field.

## Presence

Lighter-weight than document sync. Each connected client emits a
heartbeat with cursor position every 1-2s; the room rebroadcasts to other
members. The Redux `collabSlice` stores presences keyed by
`resourceId × userId`; stale entries (no heartbeat in 30s) are filtered
client-side in `usePresence` so a missed `leave` event doesn't strand a
ghost cursor.

Cursor positions for text editors carry line/col, transformed through
incoming ops the same way as document changes — so when Alice's local
cursor is at position 50 and Bob inserts 5 chars before it, Alice's
cursor stays *visually* in the same place.

## Connection resilience

`socket-io.client` reconnects with exponential backoff. The middleware
re-joins all subscribed rooms on reconnect by replaying state from the
Redux store. A naïve implementation re-fetches everything; we instead
send the last-known `version` per room and let the server replay missed
ops only.

If the gap is too large (e.g. user closed laptop for an hour), the
server returns a snapshot instead of an op stream. The threshold (1000
ops? 10k?) is tunable; default is "if catching up costs more than the
snapshot, send the snapshot."
