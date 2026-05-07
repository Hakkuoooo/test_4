/**
 * Operational Transformation for collaborative text editing.
 *
 * Implements a minimal char-based OT system: ops are `insert`, `delete`, or
 * `retain`. The `transform` function takes two concurrent ops `a` and `b`
 * (both based on the same document version) and returns `a'` such that
 * applying `b` then `a'` yields the same result as applying `a` then `b'`.
 *
 * This is the same shape used by ShareDB / Quill — sufficient for plain text
 * but not for rich-text attributes (which need transformAttributes too).
 */

export type Op =
  | { type: 'retain'; n: number }
  | { type: 'insert'; chars: string }
  | { type: 'delete'; n: number };

export type OpSequence = Op[];

export function apply(doc: string, ops: OpSequence): string {
  let cursor = 0;
  let out = '';
  for (const op of ops) {
    if (op.type === 'retain') {
      out += doc.slice(cursor, cursor + op.n);
      cursor += op.n;
    } else if (op.type === 'insert') {
      out += op.chars;
    } else if (op.type === 'delete') {
      cursor += op.n;
    }
  }
  out += doc.slice(cursor);
  return out;
}

/**
 * Transform op `a` against concurrent op `b` so that applying `b` first then
 * the transformed `a` produces the same document as the reverse order.
 *
 * `priority` resolves insert/insert ties — in collab settings this is
 * typically the client/site ID so the result is deterministic.
 */
export function transform(a: OpSequence, b: OpSequence, priority: 'left' | 'right'): OpSequence {
  const out: OpSequence = [];
  let i = 0;
  let j = 0;
  let aOp = a[i];
  let bOp = b[j];

  while (aOp || bOp) {
    if (aOp?.type === 'insert' && (priority === 'left' || !bOp || bOp.type !== 'insert')) {
      out.push(aOp);
      aOp = a[++i];
      continue;
    }
    if (bOp?.type === 'insert') {
      out.push({ type: 'retain', n: bOp.chars.length });
      bOp = b[++j];
      continue;
    }
    if (!aOp) break;
    if (!bOp) {
      out.push(aOp);
      aOp = a[++i];
      continue;
    }

    const aLen = aOp.type === 'retain' ? aOp.n : aOp.type === 'delete' ? aOp.n : 0;
    const bLen = bOp.type === 'retain' ? bOp.n : bOp.type === 'delete' ? bOp.n : 0;
    const minLen = Math.min(aLen, bLen);

    if (aOp.type === 'retain' && bOp.type === 'retain') {
      out.push({ type: 'retain', n: minLen });
    } else if (aOp.type === 'delete' && bOp.type === 'retain') {
      out.push({ type: 'delete', n: minLen });
    } else if (aOp.type === 'retain' && bOp.type === 'delete') {
      // b already deleted these chars; a's retain becomes a no-op
    } else if (aOp.type === 'delete' && bOp.type === 'delete') {
      // both deleted same range — drop a's delete
    }

    if (aLen === minLen) {
      aOp = a[++i];
    } else if (aOp.type === 'retain') {
      aOp = { type: 'retain', n: aLen - minLen };
    } else if (aOp.type === 'delete') {
      aOp = { type: 'delete', n: aLen - minLen };
    }

    if (bLen === minLen) {
      bOp = b[++j];
    } else if (bOp.type === 'retain') {
      bOp = { type: 'retain', n: bLen - minLen };
    } else if (bOp.type === 'delete') {
      bOp = { type: 'delete', n: bLen - minLen };
    }
  }

  return compact(out);
}

function compact(ops: OpSequence): OpSequence {
  const out: OpSequence = [];
  for (const op of ops) {
    const last = out[out.length - 1];
    if (last && last.type === op.type) {
      if (last.type === 'retain' && op.type === 'retain') last.n += op.n;
      else if (last.type === 'delete' && op.type === 'delete') last.n += op.n;
      else if (last.type === 'insert' && op.type === 'insert') last.chars += op.chars;
      else out.push(op);
    } else {
      if ((op.type === 'retain' || op.type === 'delete') && op.n === 0) continue;
      if (op.type === 'insert' && op.chars === '') continue;
      out.push(op);
    }
  }
  return out;
}

export function compose(a: OpSequence, b: OpSequence): OpSequence {
  return compact([...a, ...b]);
}
