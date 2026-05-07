'use client';

import { useCallback, useRef, useState } from 'react';

type MutationFn<TInput, TOutput> = (input: TInput) => Promise<TOutput>;

/**
 * Optimistic mutation helper.
 *
 * Returns an immediately-applied client value plus a `mutate` function that
 * runs the server call. On success the optimistic value is replaced with the
 * server response; on failure it's rolled back to the prior value. The hook
 * tracks an internal request id to ignore late responses if `mutate` is
 * called again before the previous resolves.
 */
export function useOptimistic<TInput, TValue>(
  initial: TValue,
  apply: (current: TValue, input: TInput) => TValue,
  mutationFn: MutationFn<TInput, TValue>,
) {
  const [value, setValue] = useState<TValue>(initial);
  const [error, setError] = useState<Error | null>(null);
  const reqIdRef = useRef(0);

  const mutate = useCallback(
    async (input: TInput) => {
      const id = ++reqIdRef.current;
      const previous = value;
      const optimistic = apply(previous, input);
      setValue(optimistic);
      setError(null);
      try {
        const result = await mutationFn(input);
        if (reqIdRef.current === id) setValue(result);
        return result;
      } catch (err) {
        if (reqIdRef.current === id) {
          setValue(previous);
          setError(err as Error);
        }
        throw err;
      }
    },
    [value, apply, mutationFn],
  );

  return { value, mutate, error };
}
