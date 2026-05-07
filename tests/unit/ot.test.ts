import { apply, compose, transform, type OpSequence } from '@/lib/realtime/ot';

describe('OT', () => {
  describe('apply', () => {
    it('applies retain + insert + delete', () => {
      const ops: OpSequence = [
        { type: 'retain', n: 5 },
        { type: 'delete', n: 1 },
        { type: 'insert', chars: '!' },
      ];
      expect(apply('hello world', ops)).toBe('hello!world');
    });

    it('preserves trailing content past final op', () => {
      const ops: OpSequence = [{ type: 'insert', chars: 'X' }];
      expect(apply('abc', ops)).toBe('Xabc');
    });
  });

  describe('transform', () => {
    /**
     * Convergence property: applying b then a' is the same as a then b'.
     * If transform is correct, both clients converge on the same document.
     */
    it('converges on concurrent inserts at different positions', () => {
      const doc = 'hello world';
      const a: OpSequence = [
        { type: 'retain', n: 5 },
        { type: 'insert', chars: '!' },
        { type: 'retain', n: 6 },
      ];
      const b: OpSequence = [
        { type: 'retain', n: 11 },
        { type: 'insert', chars: '?' },
      ];

      const aPrime = transform(a, b, 'left');
      const bPrime = transform(b, a, 'right');

      const path1 = apply(apply(doc, b), aPrime);
      const path2 = apply(apply(doc, a), bPrime);
      expect(path1).toBe(path2);
    });

    it('handles concurrent insert at same position with priority', () => {
      const doc = 'ab';
      const a: OpSequence = [
        { type: 'retain', n: 1 },
        { type: 'insert', chars: 'X' },
        { type: 'retain', n: 1 },
      ];
      const b: OpSequence = [
        { type: 'retain', n: 1 },
        { type: 'insert', chars: 'Y' },
        { type: 'retain', n: 1 },
      ];
      const aPrime = transform(a, b, 'left');
      const bPrime = transform(b, a, 'right');
      expect(apply(apply(doc, b), aPrime)).toBe(apply(apply(doc, a), bPrime));
    });

    it('handles delete vs insert at same position', () => {
      const doc = 'abc';
      const a: OpSequence = [
        { type: 'retain', n: 1 },
        { type: 'delete', n: 1 },
        { type: 'retain', n: 1 },
      ];
      const b: OpSequence = [
        { type: 'retain', n: 1 },
        { type: 'insert', chars: 'X' },
        { type: 'retain', n: 2 },
      ];
      const aPrime = transform(a, b, 'left');
      const bPrime = transform(b, a, 'right');
      expect(apply(apply(doc, b), aPrime)).toBe(apply(apply(doc, a), bPrime));
    });
  });

  describe('compose', () => {
    it('merges adjacent inserts', () => {
      const out = compose([{ type: 'insert', chars: 'a' }], [{ type: 'insert', chars: 'b' }]);
      expect(out).toEqual([{ type: 'insert', chars: 'ab' }]);
    });
  });
});
