import { useCallback, useState } from "react";

/* ---------------------------------------------------------------------------
   THE VIEW MEMORY — every screen is found again as it was left (C02).

   What a person was looking at, never what they own: the last address of
   each screen (its filters, its tab, its open panel are all in it), how far
   it was scrolled, and the explorer's selected and front cards. Per browser
   tab, in sessionStorage; read as untrusted input, anything foreign ignored.

     a tab of the bar, a space switch, a Back without history
         → `returnTo(path)`: the last address, marked as a return
     Back, Forward, a return, a reload
         → the scroll is put back
     any other link
         → a new visit: it starts at its top, with what its address says

   Forms are not here: a draft outlives the browser tab (`use-form-draft.ts`).
   ------------------------------------------------------------------------ */

export const VIEWS_KEY = "ethala.views";
const VERSION = 1;
/** Oldest forgotten first: a session never grows this without end. */
const MAX_ENTRIES = 60;
const MAX_TEXT = 600;
const MAX_SCROLL = 1_000_000;

/** `key` is the criteria the view belongs to: another search ignores it. */
export type ExploreView = { key: string; selected: string | null; card: string | null };
/** Where a map was left, and which results it had framed. */
export type MapView = { center: [number, number]; zoom: number; frame: string | null };
export type Views = {
  last: Record<string, string>;
  scroll: Record<string, number>;
  explore: Record<string, ExploreView>;
  maps: Record<string, MapView>;
};

const empty = (): Views => ({ last: {}, scroll: {}, explore: {}, maps: {} });
const text = (value: unknown): value is string => typeof value === "string" && value.length <= MAX_TEXT;
const record = (value: unknown): [string, unknown][] =>
  value && typeof value === "object" && !Array.isArray(value) ? Object.entries(value).filter(([key]) => text(key)).slice(-MAX_ENTRIES) : [];

export function parseViews(raw: string | null): Views {
  const views = empty();
  let value: unknown;
  try {
    value = JSON.parse(raw ?? "null");
  } catch {
    return views;
  }
  if (!value || typeof value !== "object" || (value as { v?: unknown }).v !== VERSION) return views;
  const stored = value as Record<string, unknown>;
  for (const [path, search] of record(stored.last)) {
    if (path.startsWith("/") && text(search) && (search === "" || search.startsWith("?"))) views.last[path] = search;
  }
  for (const [address, y] of record(stored.scroll)) {
    if (typeof y === "number" && Number.isFinite(y) && y >= 0 && y <= MAX_SCROLL) views.scroll[address] = Math.round(y);
  }
  for (const [context, view] of record(stored.explore)) {
    const v = view as Partial<ExploreView> | null;
    const id = (x: unknown) => x === null || (text(x) && x.length > 0);
    if (v && typeof v === "object" && text(v.key) && id(v.selected) && id(v.card)) {
      views.explore[context] = { key: v.key, selected: v.selected ?? null, card: v.card ?? null };
    }
  }
  for (const [context, view] of record(stored.maps)) {
    const v = view as Partial<MapView> | null;
    const inRange = (n: unknown, most: number) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= most;
    if (v && Array.isArray(v.center) && inRange(v.center[0], 180) && inRange(v.center[1], 90) && inRange(v.zoom, 24) && (v.frame === null || text(v.frame))) {
      views.maps[context] = { center: [v.center[0], v.center[1]], zoom: v.zoom!, frame: v.frame };
    }
  }
  return views;
}

export const serializeViews = (views: Views) => JSON.stringify({ v: VERSION, ...views });

let views: Views | null = null;
function read(): Views {
  if (views) return views;
  try {
    views = parseViews(sessionStorage.getItem(VIEWS_KEY));
  } catch {
    views = empty();
  }
  return views;
}
function write() {
  try {
    sessionStorage.setItem(VIEWS_KEY, serializeViews(read()));
  } catch {
    /* view state only: a full or blocked storage loses nothing that matters */
  }
}
/** Last written, last forgotten. */
function put<T>(entries: Record<string, T>, key: string, value: T) {
  delete entries[key];
  entries[key] = value;
  const keys = Object.keys(entries);
  if (keys.length > MAX_ENTRIES) delete entries[keys[0]];
}

/** Answers and arrivals said once: coming back does not say them again. */
const ONCE = ["published", "proposed"];
function lasting(search: string) {
  const params = new URLSearchParams(search);
  if (!ONCE.some((key) => params.has(key))) return search;
  ONCE.forEach((key) => params.delete(key));
  return params.size ? `?${params}` : "";
}

type Address = { pathname: string; search: string };

/** The view of a screen that holds several (`?view=`, `?tab=`). */
export function viewIn(search: string): string {
  const params = new URLSearchParams(search);
  return params.get("view") ?? params.get("tab") ?? "";
}

/** Leaving a screen (or the page): where it was, and how far down. */
export function rememberScreen({ pathname, search }: Address, scroll: number) {
  put(read().last, pathname, lasting(search));
  put(read().last, `${pathname}#${viewIn(search)}`, lasting(search));
  put(read().scroll, pathname + search, scroll);
  write();
}

export const lastScroll = ({ pathname, search }: Address): number => read().scroll[pathname + search] ?? 0;

/** Navigation state marking a return, so the scroll comes back too. */
export const RETURN = { returning: true } as const;
export const isReturn = (state: unknown): boolean => Boolean((state as { returning?: unknown } | null)?.returning);

/** Where `path` was left: the address to go back to. A path that already says
    what to show (`?…`) is an explicit choice and is kept as it is; one never
    opened gives `first`. */
export function lastAddress(path: string, first = path): string {
  if (path.includes("?")) return path;
  const left = read().last[path];
  return left === undefined ? first : path + left;
}

/** What a view of `path` was left showing, or null when it was never opened. */
export const lastView = (path: string, view: string): string | null => read().last[`${path}#${view}`] ?? null;

export function readExploreView(context: string, key: string): ExploreView | null {
  const view = read().explore[context];
  return view?.key === key ? view : null;
}
export function writeExploreView(context: string, view: ExploreView) {
  put(read().explore, context, view);
  write();
}

export const readMapView = (context: string): MapView | null => read().maps[context] ?? null;
export function writeMapView(context: string, view: MapView) {
  put(read().maps, context, view);
  write();
}

/* ---- What must not reach any storage: this visit's memory only. ------- */
const visit = new Map<string, unknown>();

/** Component state that survives leaving the screen, for this visit. For what
    an address cannot carry — an open panel, a private point on the map. */
export function useViewState<T>(key: string, initial: T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(() => (visit.has(key) ? (visit.get(key) as T) : initial));
  const set = useCallback((next: T) => {
    visit.set(key, next);
    setValue(next);
  }, [key]);
  return [value, set];
}

/** Signing out, or starting the demo again: the next person finds no trace. */
export function forgetViews() {
  views = empty();
  visit.clear();
  try {
    sessionStorage.removeItem(VIEWS_KEY);
  } catch {
    /* nothing stored */
  }
}
