import { HOME_VIEWS, REQUEST_TABS, homeViewFrom, ownerRequestsOpening, requestsTabFrom } from "@/data/navigation";
import type { DemoState } from "@/state/demo/reducer";
import type { Workspace } from "@/data/workspace";
import { lastAddress, lastView } from "@/lib/view-memory";
import type { NavDestination } from "../workspace-nav";

/**
 * THE PAGES OF THE DECK, in the order of the bar: a tab that holds several
 * views (Accueil, Demandes) gives one page to each, so a finger passes through
 * « Mes animaux », « Explorer », « Reçues », « Envoyées »… as they are drawn.
 * Nothing here is a new place: every page is a tab or a view that exists.
 */
export type DeckSlot = {
  key: string;
  /** The tab of the bar, by its position. */
  tab: number;
  path: string;
  /** The view of that tab, as its address names it. */
  view: string | null;
};

type Address = { pathname: string; search: string };

const VIEWS: Record<string, readonly string[]> = {
  "/": HOME_VIEWS,
  "/owner/requests": REQUEST_TABS,
  "/sitter/requests": REQUEST_TABS,
};

export function deckSlots(workspace: Workspace, destinations: NavDestination[], phone: boolean): DeckSlot[] {
  return destinations
    .filter((d) => phone || !d.mobileOnly)
    .flatMap(({ to }, tab) => (VIEWS[to] ?? [null]).map((view) => ({ key: [workspace, to, view].filter(Boolean).join(" "), tab, path: to, view })));
}

/** The page an address belongs to, or -1: a screen under a tab is not in the deck. */
export function slotAt(slots: DeckSlot[], { pathname, search }: Address, state: DemoState): number {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const params = new URLSearchParams(search);
  const view = path === "/" ? homeViewFrom(params)
    : path === "/owner/requests" ? requestsTabFrom(params, ownerRequestsOpening(state))
    : VIEWS[path] ? requestsTabFrom(params) : null;
  return slots.findIndex((slot) => slot.path === path && slot.view === view);
}

/* What an address opens over its page — an animal's sheet, the creation
   panel, a request read in place: a page that waits beside another has none. */
const OVER = ["panel", "animal", "pet", "intent", "open"];
export const opensOver = (search: string) => ["panel", "animal", "open"].some((key) => new URLSearchParams(search).has(key));

/** A page's own address: nothing open over it, and its view named, so it
    never turns into another view while it waits. */
export function restingSearch({ path, view }: Pick<DeckSlot, "path" | "view">, search: string): string {
  const params = new URLSearchParams(search);
  const covered = opensOver(search);
  const unnamed = view !== null && path !== "/" && params.get("tab") !== view;
  if (!covered && !unnamed) return search;
  if (covered) OVER.forEach((key) => params.delete(key));
  if (unnamed) params.set("tab", view);
  return params.size ? `?${params}` : "";
}

/** Where a page not visited yet in this deck stands: as it was left, or as it
    opens the first time. */
export function slotAddress(slot: Pick<DeckSlot, "path" | "view">): Address {
  const { path, view } = slot;
  if (view === null) {
    const [pathname, search = ""] = lastAddress(path).split("?");
    return { pathname, search: restingSearch(slot, search && `?${search}`) };
  }
  const first = path === "/" ? (view === "explore" ? "?view=explore" : "") : `?tab=${view}`;
  /* Accueil's first view has no name in its address. */
  const left = lastView(path, path === "/" && view === HOME_VIEWS[0] ? "" : view);
  return { pathname: path, search: restingSearch(slot, left ?? first) };
}
