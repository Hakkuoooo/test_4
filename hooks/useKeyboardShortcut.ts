'use client';

import { useEffect } from 'react';

interface ShortcutOptions {
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
}

export function useKeyboardShortcut(
  key: string,
  handler: (e: KeyboardEvent) => void,
  options: ShortcutOptions = {},
): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== key.toLowerCase()) return;
      if (!!options.meta !== (e.metaKey || e.ctrlKey)) return;
      if (!!options.shift !== e.shiftKey) return;
      if (!!options.alt !== e.altKey) return;
      handler(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [key, handler, options.meta, options.shift, options.alt]);
}
