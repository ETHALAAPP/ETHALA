import { useCallback, useRef } from "react";

/** A handler that keeps one identity and always runs its latest version: what
    lets a card given it be skipped when nothing about that card changed. For
    events only — never called while rendering. */
export function useEvent<A extends unknown[], R>(handler: (...args: A) => R): (...args: A) => R {
  const latest = useRef(handler);
  latest.current = handler;
  return useCallback((...args: A) => latest.current(...args), []);
}
