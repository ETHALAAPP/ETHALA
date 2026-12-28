import { createContext, useCallback, useContext, useReducer, type SetStateAction } from "react";

// Owned by a single signed-in frame. No evidence, search or drafts in storage.
export const Desk = createContext<Map<string, unknown> | null>(null);

export function remember(cache: Map<string, unknown>, key: string, value: unknown) {
  cache.delete(key);
  cache.set(key, value);
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
}

export function useDeskState<T>(key: string, initial: T) {
  const cache = useContext(Desk)!;
  const [, render] = useReducer((n) => n + 1, 0);
  const current = cache.has(key) ? (cache.get(key) as T) : initial;
  const change = useCallback(
    (update: SetStateAction<T>) => {
      const value = cache.has(key) ? (cache.get(key) as T) : initial;
      remember(cache, key, typeof update === "function" ? (update as (before: T) => T)(value) : update);
      render();
    },
    [cache, key, initial],
  );
  return [current, change] as const;
}

export type PanelState = { id: string; context: import("@/data/office").Reference; write: boolean };
export const KnownAccounts = createContext<ReadonlySet<string>>(new Set());
export const Panel = createContext<(panel: PanelState) => void>(() => {});
