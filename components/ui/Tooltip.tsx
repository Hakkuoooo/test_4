'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open ? (
        <span
          role="tooltip"
          className={cn(
            'absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap',
            'rounded bg-slate-900 px-2 py-1 text-xs text-white shadow-md',
          )}
        >
          {label}
        </span>
      ) : null}
    </span>
  );
}
