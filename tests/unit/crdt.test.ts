import { lwwMerge, lwwUpdate } from '@/lib/realtime/crdt';

describe('lww register', () => {
  it('keeps higher timestamp value', () => {
    const a = { value: 'old', timestamp: 1, authorId: 'a' };
    const b = { value: 'new', timestamp: 2, authorId: 'b' };
    expect(lwwMerge(a, b).value).toBe('new');
    expect(lwwMerge(b, a).value).toBe('new');
  });

  it('breaks ties by authorId for determinism', () => {
    const a = { value: 'A', timestamp: 5, authorId: 'a' };
    const b = { value: 'B', timestamp: 5, authorId: 'b' };
    expect(lwwMerge(a, b).authorId).toBe('b');
    expect(lwwMerge(b, a).authorId).toBe('b');
  });

  it('lwwUpdate monotonically advances timestamp', () => {
    const initial = { value: 'x', timestamp: 100, authorId: 'a' };
    const next = lwwUpdate(initial, 'y', 'b', 50);
    expect(next.timestamp).toBeGreaterThan(initial.timestamp);
  });
});
