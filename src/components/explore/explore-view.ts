/* ---------------------------------------------------------------------------
   The Explorer's view state across a profile and Back (ETHALA 1.5, D10).

   Which sitter was selected and how far the list was scrolled, kept in
   sessionStorage for THIS tab, keyed by the criteria address so another
   search never inherits it. View state only: it is not the person's data,
   it creates no history entry, and it is read as untrusted input — anything
   foreign is ignored whole.
   ------------------------------------------------------------------------ */

export const EXPLORE_VIEW_KEY = "ethala.explore.view";

export type ExploreView = { key: string; selected: string | null; scroll: number; first?: string; card?: string };

const MAX_ID = 120;
const MAX_SCROLL = 1_000_000;

export function serializeExploreView(view: ExploreView): string {
  return JSON.stringify({ v: 1, key: view.key, selected: view.selected, scroll: view.scroll, first: view.first, card: view.card });
}

export function parseExploreView(raw: string | null, key: string): ExploreView | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (v.v !== 1 || v.key !== key) return null;
  const picked = v.selected;
  let selected: string | null = null;
  if (typeof picked === "string" && picked.length > 0 && picked.length <= MAX_ID) selected = picked;
  else if (picked !== null) return null;
  const scroll = v.scroll;
  if (typeof scroll !== "number" || !Number.isFinite(scroll) || scroll < 0 || scroll > MAX_SCROLL) return null;
  const first = typeof v.first === "string" && v.first.length > 0 && v.first.length <= MAX_ID ? v.first : undefined;
  const card = typeof v.card === "string" && v.card.length > 0 && v.card.length <= MAX_ID ? v.card : undefined;
  return { key, selected, scroll: Math.round(scroll), ...(first && { first }), ...(card && { card }) };
}

export function readExploreView(key: string): ExploreView | null {
  try {
    return parseExploreView(sessionStorage.getItem(EXPLORE_VIEW_KEY), key);
  } catch {
    return null;
  }
}

export function writeExploreView(view: ExploreView): void {
  try {
    sessionStorage.setItem(EXPLORE_VIEW_KEY, serializeExploreView(view));
  } catch {
    /* view state only: a full or blocked storage loses nothing that matters */
  }
}
