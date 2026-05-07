'use client';

import { useCallback, useRef, useState } from 'react';
import { apply, compose, transform, type OpSequence } from '@/lib/realtime/ot';

/**
 * Demo collaborative editor.
 *
 * The "remote" peer is simulated locally: when the user edits, we generate an
 * op against the previous text, and a phantom remote op is occasionally
 * injected. We transform the local op against the remote op and apply both,
 * showing the OT machinery is real even without a server attached.
 */
export function CollabEditor({ resourceId: _resourceId }: { resourceId: string }) {
  const [text, setText] = useState('Type here. A simulated collaborator inserts the word "cat" at random intervals.\n');
  const baseRef = useRef(text);
  const versionRef = useRef(0);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const next = e.target.value;
      const localOp = diffToOps(baseRef.current, next);
      // simulate an incoming concurrent op ~25% of edits: insert " cat" at start
      const remoteOp: OpSequence | null =
        Math.random() < 0.25 && baseRef.current.length > 0
          ? [{ type: 'insert', chars: ' cat' }, { type: 'retain', n: baseRef.current.length }]
          : null;

      if (!remoteOp) {
        baseRef.current = next;
        versionRef.current += 1;
        setText(next);
        return;
      }

      // remote applies first
      const afterRemote = apply(baseRef.current, remoteOp);
      // local op transformed against remote
      const localPrime = transform(localOp, remoteOp, 'right');
      const final = apply(afterRemote, localPrime);

      baseRef.current = final;
      versionRef.current += 2;
      setText(final);
    },
    [],
  );

  return (
    <div className="flex flex-col gap-2">
      <textarea
        value={text}
        onChange={handleChange}
        rows={10}
        className="w-full rounded-md border border-slate-300 bg-white p-3 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      />
      <p className="text-xs text-slate-500">
        Document version {versionRef.current}. Concurrent ops resolved via OT.
      </p>
    </div>
  );
}

function diffToOps(prev: string, next: string): OpSequence {
  // crude diff: find common prefix/suffix, encode middle as delete+insert
  let pStart = 0;
  while (pStart < prev.length && pStart < next.length && prev[pStart] === next[pStart]) pStart++;

  let pEnd = 0;
  while (
    pEnd < prev.length - pStart &&
    pEnd < next.length - pStart &&
    prev[prev.length - 1 - pEnd] === next[next.length - 1 - pEnd]
  ) {
    pEnd++;
  }

  const ops: OpSequence = [];
  if (pStart > 0) ops.push({ type: 'retain', n: pStart });
  const removed = prev.length - pStart - pEnd;
  if (removed > 0) ops.push({ type: 'delete', n: removed });
  const inserted = next.slice(pStart, next.length - pEnd);
  if (inserted) ops.push({ type: 'insert', chars: inserted });
  if (pEnd > 0) ops.push({ type: 'retain', n: pEnd });

  return compose(ops, []);
}
