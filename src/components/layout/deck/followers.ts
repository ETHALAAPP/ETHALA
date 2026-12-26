/* ---------------------------------------------------------------------------
   WHAT FOLLOWS THE PAGES — the bars that stay in place while a finger moves
   the pages, and show how far it has gone: the phone's bottom bar, the
   header's underline on a tablet, and the views bar when both pages are
   views of one screen.

   Each follower is measured once, as the gesture is claimed, then only
   written to: a transform or a variable on one element, never a layout read.
   `at(x)` takes the offset of the current page, in physical pixels.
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
export type Follower = { at(x: number): void; stop(): void };

/** The page being uncovered, and how much of it shows (0 to 1). */
function uncovered(stage: Stage, x: number) {
  const next = x === 0 ? null : stage.beside[x < 0 ? 1 : -1];
  return { next, share: next ? Math.min(1, Math.abs(x) / stage.width) : 0 };
}
const between = (a: number, b: number, share: number) => a + (b - a) * share;

/** The phone's bar: the capsule and the light icons it carries, back by as
    much. Written as two transforms: the variable they read at rest
    (`--nav-pos`) would restyle every icon in it, at every frame. */
function bottomBar(stage: Stage): Follower | null {
  const capsule = document.querySelector<HTMLElement>(".workspace-bar .nav-capsule");
  const icons = capsule?.firstElementChild as HTMLElement | null | undefined;
  if (!capsule || !icons || !capsule.getClientRects().length) return null;
  const way = getComputedStyle(capsule).direction === "rtl" ? -100 : 100;
  capsule.dataset.held = "";
  return {
    at(x) {
      const { next, share } = uncovered(stage, x);
      const place = way * (next ? between(stage.tab, next.tab, share) : stage.tab);
      capsule.style.transform = `translateX(${place}%)`;
      icons.style.transform = `translateX(${-place / icons.childElementCount}%)`;
    },
    stop() {
      capsule.style.transform = "";
      icons.style.transform = "";
      release(capsule);
    },
  };
}

/** A tablet's header: the underline goes from one name to the other. */
function headerLine(stage: Stage): Follower | null {
  const line = document.querySelector<HTMLElement>(".app-header .header-underline");
  const links = line?.parentElement ? [...line.parentElement.querySelectorAll<HTMLElement>("[data-tab-content]")] : [];
  if (!line || !links.length || !line.getClientRects().length) return null;
  const origin = line.parentElement!.getBoundingClientRect().left;
  const places = links.map((el) => ({ x: el.getBoundingClientRect().left - origin, width: el.offsetWidth }));
  const from = places[stage.tab];
  if (!from) return null;
  line.dataset.held = "";
  return {
    at(x) {
      const { next, share } = uncovered(stage, x);
      const to = (next && places[next.tab]) || from;
      line.style.setProperty("--u-x", `${between(from.x, to.x, share)}px`);
      line.style.setProperty("--u-w", `${between(from.width, to.width, share)}px`);
    },
    stop: () => release(line),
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
    page, and its mark goes from one view to the other. */
function views(stage: Stage): Follower | null {
  const bar = viewsBar(stage.pane);
  const own = segmentOf(stage.pane);
  if (!bar || !own) return null;
  const theirs = ([-1, 1] as const).map((side) => {
    const next = stage.beside[side];
    return next?.sameScreen ? { bar: viewsBar(next.pane), place: segmentOf(next.pane)?.place } : null;
  });
  if (!theirs.some(Boolean)) return null;
  own.mark.dataset.held = "";
  return {
    at(x) {
      const { share } = uncovered(stage, x);
      const next = x === 0 ? null : theirs[x < 0 ? 1 : 0];
      bar.style.transform = next ? `translate3d(${-x}px,0,0)` : "";
      theirs.forEach((other) => other?.bar && (other.bar.style.visibility = other === next ? "hidden" : ""));
      SEG.forEach((name, i) => own.mark.style.setProperty(name, `${between(own.place[i], next?.place?.[i] ?? own.place[i], share)}px`));
    },
    stop() {
      bar.style.transform = "";
      theirs.forEach((other) => other?.bar && (other.bar.style.visibility = ""));
      release(own.mark);
      SEG.forEach((name) => own.mark.style.removeProperty(name));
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
  const own = find(stage.pane);
  const theirs = ([-1, 1] as const).map((side) => {
    const next = stage.beside[side];
    return next?.sameScreen ? { el: find(next.pane), side } : null;
  });
  if (!theirs.some(Boolean)) return null;
  const all = [own, ...theirs.map((other) => other?.el)].filter((el): el is HTMLElement => Boolean(el));
  all.forEach((el) => (el.dataset.held = ""));
  return {
    at(x) {
      const { share } = uncovered(stage, x);
      const next = x === 0 ? null : theirs[x < 0 ? 1 : 0];
      if (own) {
        own.style.transform = next ? `translate3d(${-x}px,0,0)` : "";
        own.style.opacity = next ? String(1 - share) : "";
      }
      theirs.forEach((other) => {
        if (!other?.el) return;
        other.el.style.transform = other === next ? `translate3d(${-(x + other.side * stage.width)}px,0,0)` : "";
        /* Whole under the one that fades: the circle never thins out. */
        other.el.style.opacity = other === next && !own ? String(share) : "";
      });
    },
    stop() {
      all.forEach((el) => {
        el.style.transform = "";
        el.style.opacity = "";
        release(el);
      });
    },
  };
}

/** Back to its own transition, once the place it was left in is painted. */
function release(el: HTMLElement) {
  requestAnimationFrame(() => requestAnimationFrame(() => delete el.dataset.held));
}

export function followersOf(stage: Stage): Follower {
  const all = [bottomBar(stage), headerLine(stage), views(stage), viewAction(stage)].filter((f): f is Follower => f !== null);
  return { at: (x) => all.forEach((f) => f.at(x)), stop: () => all.forEach((f) => f.stop()) };
}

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
