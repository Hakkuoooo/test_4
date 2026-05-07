/**
 * Last-Writer-Wins CRDT for non-text fields (project title, status, due date).
 *
 * For pure-text collaboration we use OT (lib/realtime/ot.ts) because it
 * preserves user intent on concurrent edits. For scalar fields where intent
 * preservation isn't meaningful, an LWW register with a Lamport-clock-style
 * timestamp is simpler and conflict-free.
 */

export interface LwwRegister<T> {
  value: T;
  timestamp: number;
  authorId: string;
}

export function lwwMerge<T>(a: LwwRegister<T>, b: LwwRegister<T>): LwwRegister<T> {
  if (a.timestamp > b.timestamp) return a;
  if (b.timestamp > a.timestamp) return b;
  return a.authorId > b.authorId ? a : b;
}

export function lwwUpdate<T>(
  current: LwwRegister<T>,
  value: T,
  authorId: string,
  now = Date.now(),
): LwwRegister<T> {
  return { value, timestamp: Math.max(now, current.timestamp + 1), authorId };
}
