import { createContext, useContext, useRef, useSyncExternalStore } from "react";

import type { DemoAction, DemoState } from "./reducer";
import type { DemoStore } from "./store";

/** Why a save did not happen. Both leave the visitor's input untouched.
 *
 *  - `storage`: the browser refused the write, or the record did not read
 *    back as written (Audit 1.3.1 A-02).
 *  - `conflict`: what this form was about to overwrite changed in another tab
 *    since the form was opened (A-19). Nothing is written until the visitor
 *    chooses whose version wins.
 */
export type SaveFailureReason = "storage" | "conflict";

export type SaveResult = { ok: true; state: DemoState } | { ok: false; reason: SaveFailureReason };

/** One action, several applied atomically, or a function of the state they
    will actually be applied to. The function form matters across tabs: a
    patch built from what THIS tab rendered could carry stale copies of fields
    another tab has since changed, while one built from the freshly read state
    cannot. */
export type CommitInput =
  | DemoAction
  | readonly DemoAction[]
  /* `null`: the record this save was for no longer exists (another tab
     erased it). Refused as a conflict — never reported as saved. */
  | ((base: DemoState) => DemoAction | readonly DemoAction[] | null);

export type CommitGuard = {
  /** The part of the state this save would overwrite. */
  watch: (state: DemoState) => unknown;
  /** `stableStringify(watch(state))` as it was when the form was opened. */
  expected: string;
};

export type DemoContextValue = {
  state: DemoState;
  /**
   * Best effort, for VIEW state only — which side is shown, the intro seen, a
   * request bookmark. Applied in memory even if storage refuses it, because
   * navigation must not break in a browser that cannot persist.
   */
  dispatch: (action: DemoAction) => void;
  /**
   * Transactional, for everything the visitor would call "my data". The new
   * state is shown ONLY once it is confirmed on disk; on failure nothing
   * changes and the caller must say so instead of moving on.
   */
  commit: (input: CommitInput, options?: { guard?: CommitGuard }) => SaveResult;
};

export const DemoContext = createContext<DemoContextValue | null>(null);

/** Throws rather than returning a silent default: a screen reading demo state
    outside the provider is a wiring bug, and a default would hide it behind an
    empty list that looks like a legitimate empty state. */
export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside <DemoProvider>");
  return ctx;
}

/* ------------------------------------------------------- a part of the state
   `useDemo` hears of every save: right for a screen that reads the state at
   large, wasteful for what is drawn many times over (each card of a stack,
   each picture) or everywhere (the space's ground, the session). Those ask
   for their part, and are drawn again when that part changes, not otherwise.
   The rules of a save are the store's, whoever asks. */

/** The store itself, which never changes. */
export const DemoStoreContext = createContext<DemoStore | null>(null);

function useDemoStore(): DemoStore {
  const store = useContext(DemoStoreContext);
  if (!store) throw new Error("useDemoSelector and useDemoActions must be used inside <DemoProvider>");
  return store;
}

/** The same things, in the same order. */
export const sameItems = <T>(a: readonly T[], b: readonly T[]): boolean =>
  a === b || (a.length === b.length && a.every((item, i) => Object.is(item, b[i])));
/** The same fields, holding the same values. */
export function sameFields<T extends object | null>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a) as (keyof T)[];
  return keys.length === Object.keys(b).length && keys.every((key) => key in b && Object.is(a[key], b[key]));
}

/** Reads a part of the state, and gives back the very value it gave before for
    as long as the part is the `same`: what depends on it has nothing to do. */
export function createReader<T>(same: (a: T, b: T) => boolean) {
  let last: { state: DemoState; select: (state: DemoState) => T; value: T } | null = null;
  return (state: DemoState, select: (state: DemoState) => T): T => {
    if (last?.state === state && last.select === select) return last.value;
    const value = select(state);
    last = { state, select, value: last && same(last.value, value) ? last.value : value };
    return last.value;
  };
}

/** One part of the state. `select` may be asked before the component's parent
    knows of the change: it never assumes that what it looks for is there. */
export function useDemoSelector<T>(select: (state: DemoState) => T, same: (a: T, b: T) => boolean = Object.is): T {
  const store = useDemoStore();
  const reader = useRef<ReturnType<typeof createReader<T>> | null>(null);
  const read = (reader.current ??= createReader(same));
  const part = () => read(store.getState(), select);
  return useSyncExternalStore(store.subscribe, part, part);
}

/** To change the state, or to read it when something happens, without hearing
    of its changes. */
export const useDemoActions = (): Pick<DemoStore, "getState" | "dispatch" | "commit"> => useDemoStore();

/**
 * JSON with object keys sorted, so two equal values always produce the same
 * string — a record read back from storage does not keep the key order of the
 * one in memory, and a guard comparing them must not see a change that is not
 * there. `undefined` fields are dropped, as JSON drops them.
 */
export function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(
        Object.keys(v as Record<string, unknown>)
          .sort()
          .map((k) => [k, (v as Record<string, unknown>)[k]]),
      );
    }
    return v;
  }) ?? "null";
}
