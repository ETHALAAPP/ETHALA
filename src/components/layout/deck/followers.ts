/* ---------------------------------------------------------------------------
   WHAT FOLLOWS THE PAGES — the bars that stay in place while a finger moves
   the pages, and show how far it has gone: the phone's bottom bar, the
   header's underline on a tablet, and the views bar when both pages are
   views of one screen.

   Each follower is measured once, before anything of the gesture is written,
   and from then on only says how it is drawn when the current page stands `x`
   physical pixels from its place: a transform, an opacity, on one element.
   The same answer is written under the finger, frame by frame, and given
   whole to the browser once the finger has let go (`use-deck-gesture`).
   ------------------------------------------------------------------------ */

export type Side = -1 | 1;
export type Neighbour = { pane: HTMLElement; tab: number; sameScreen: boolean } | null;
export type Stage = {
  width: number;
  pane: HTMLElement;
  /** The tab of the bar the current page is under. */
  tab: number;
  beside: Record<Side, Neighbour>;
};
export type Drawn = { el: HTMLElement; transform?: string; opacity?: number };
export type Follower = {
  /** What stops moving by itself meanwhile. */
  holds: HTMLElement[];
  /** `side`: the page being uncovered. */
  at(x: number, side: Side | 0): Drawn[];
};

const between = (a: number, b: number, share: number) => a + (b - a) * share;
const slide = (x: number) => `translate3d(${x}px,0,0)`;
/** The page being uncovered, and how much of it shows (0 to 1). */
function uncovered(stage: Stage, x: number, side: Side | 0) {
  const next = side ? stage.beside[side] : null;
  return { next, share: next ? Math.min(1, Math.abs(x) / stage.width) : 0 };
}

/** The phone's bar: the capsule and the light icons it carries, back by as
    much. Written as two transforms: the variable they read at rest
    (`--nav-pos`) would restyle every icon in it, at every frame. */
function bottomBar(stage: Stage): Follower | null {
  const capsule = document.querySelector<HTMLElement>(".workspace-bar .nav-capsule");
  const icons = capsule?.firstElementChild as HTMLElement | null | undefined;
  if (!capsule || !icons || !capsule.getClientRects().length) return null;
  const way = getComputedStyle(capsule).direction === "rtl" ? -100 : 100;
  const count = icons.childElementCount;
  return {
    holds: [capsule],
    at(x, side) {
      const { next, share } = uncovered(stage, x, side);
      const place = way * (next ? between(stage.tab, next.tab, share) : stage.tab);
      return [{ el: capsule, transform: `translateX(${place}%)` }, { el: icons, transform: `translateX(${-place / count}%)` }];
    },
  };
}

type Mark = { x: number; width: number };
/** A line going from one name to another, drawn at the first one's length. */
const stretch = (from: Mark, to: Mark, share: number) =>
  `translateX(${between(from.x, to.x, share)}px)${from.width && to.width !== from.width ? ` scaleX(${between(from.width, to.width, share) / from.width})` : ""}`;

/** A tablet's header: the underline goes from one name to the other. */
function headerLine(stage: Stage): Follower | null {
  const line = document.querySelector<HTMLElement>(".app-header .header-underline");
  const links = line?.parentElement ? [...line.parentElement.querySelectorAll<HTMLElement>("[data-tab-content]")] : [];
  if (!line || !links.length || !line.getClientRects().length) return null;
  const origin = line.parentElement!.getBoundingClientRect().left;
  const places = links.map((el): Mark => ({ x: el.getBoundingClientRect().left - origin, width: el.offsetWidth }));
  const from = places[stage.tab];
  if (!from) return null;
  return {
    holds: [line],
    at(x, side) {
      const { next, share } = uncovered(stage, x, side);
      return [{ el: line, transform: stretch(from, (next && places[next.tab]) || from, share) }];
    },
  };
}

const SEG = ["--seg-x", "--seg-w", "--seg-lx", "--seg-lw"] as const;
const viewsBar = (pane: HTMLElement) => pane.querySelector<HTMLElement>(".workspace-tabs");
const segmentOf = (pane: HTMLElement) => {
  const list = viewsBar(pane)?.querySelector<HTMLElement>("[data-segmented]");
  const mark = list?.querySelector<HTMLElement>(".seg-indicator");
  return list && mark ? { mark, place: SEG.map((name) => parseFloat(list.style.getPropertyValue(name)) || 0) } : null;
};

/** The views bar between two views of one screen: it does not travel with the
    page, and its mark goes from one view to the other — a phone's capsule
    under the whole tab, with the icons it carries; a line under the words
    from md (`.seg-indicator`, index.css). */
function views(stage: Stage): Follower | null {
  const bar = viewsBar(stage.pane);
  const own = segmentOf(stage.pane);
  if (!bar || !own) return null;
  const words = window.matchMedia("(min-width: 768px)").matches;
  const markOf = (place: number[] | undefined): Mark | null => (place ? { x: place[words ? 2 : 0], width: place[words ? 3 : 1] } : null);
  const from = markOf(own.place)!;
  const carried = words ? null : own.mark.querySelector<HTMLElement>(".seg-carried");
  const theirs = ([-1, 1] as const).flatMap((side) => {
    const next = stage.beside[side];
    return next?.sameScreen ? [{ side, bar: viewsBar(next.pane), mark: markOf(segmentOf(next.pane)?.place) }] : [];
  });
  if (!theirs.length) return null;
  return {
    holds: [own.mark],
    at(x, side) {
      const { share } = uncovered(stage, x, side);
      const next = theirs.find((other) => other.side === side);
      const to = next?.mark ?? from;
      return [
        { el: bar, transform: next ? slide(-x) : "" },
        /* One bar is seen: the one that is already there. */
        ...theirs.flatMap((other) => (other.bar ? [{ el: other.bar, opacity: other === next ? 0 : 1 }] : [])),
        { el: own.mark, transform: stretch(from, to, share) },
        ...(carried ? [{ el: carried, transform: `translateX(calc(.25rem - ${between(from.x, to.x, share)}px))` }] : []),
      ];
    },
  };
}

/** The one action beside the views bar (« Ajouter », « Filtrer ») has the same
    place on every view: it stays there too, and turns into the other's. */
function viewAction(stage: Stage): Follower | null {
  const find = (pane: HTMLElement) => {
    const bar = viewsBar(pane)?.getBoundingClientRect();
    const el = pane.querySelector<HTMLElement>("[data-view-action]");
    const box = el?.getBoundingClientRect();
    return el && bar && box && box.width > 0 && box.top < bar.bottom && box.bottom > bar.top ? el : null;
  };
  const theirs = ([-1, 1] as const).flatMap((side) => {
    const next = stage.beside[side];
    return next?.sameScreen ? [{ side, el: find(next.pane) }] : [];
  });
  if (!theirs.length) return null;
  const own = find(stage.pane);
  return {
    holds: [own, ...theirs.map((other) => other.el)].filter((el): el is HTMLElement => Boolean(el)),
    at(x, side) {
      const { share } = uncovered(stage, x, side);
      const next = theirs.find((other) => other.side === side);
      return [
        ...(own ? [{ el: own, transform: next ? slide(-x) : "", opacity: next ? 1 - share : 1 }] : []),
        ...theirs.flatMap((other) => (other.el ? [{
          el: other.el,
          transform: other === next ? slide(-(x + other.side * stage.width)) : "",
          /* Whole under the one that fades: the circle never thins out. */
          opacity: other === next && !own ? share : 1,
        }] : [])),
      ];
    },
  };
}

/** Back to its own transition, once the place it was left in is painted. */
export function release(el: HTMLElement) {
  requestAnimationFrame(() => requestAnimationFrame(() => delete el.dataset.held));
}

/** Everything that follows, measured now. */
export const followersOf = (stage: Stage): Follower[] =>
  [bottomBar(stage), headerLine(stage), views(stage), viewAction(stage)].filter((f): f is Follower => f !== null);

/** A tap on a view: the new page's bar takes over where the old one's mark
    stood, and slides from there, as one bar does. */
export function handOver(from: HTMLElement, to: HTMLElement) {
  const before = segmentOf(from), after = segmentOf(to);
  if (!before || !after) return;
  after.mark.dataset.held = "";
  SEG.forEach((name, i) => after.mark.style.setProperty(name, `${before.place[i]}px`));
  after.mark.getBoundingClientRect();
  delete after.mark.dataset.held;
  SEG.forEach((name) => after.mark.style.removeProperty(name));
}
