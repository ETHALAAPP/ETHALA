import { useEffect, type RefObject } from "react";

import { landing, pageOffset, plot, settle, speedometer, DECK } from "@/lib/deck-motion";
import { keySamples, play, sleepBefore, type Part } from "@/lib/flight";
import { GESTURE, lockAxis } from "@/lib/gesture-axis";
import { motionReduced } from "@/lib/motion";
import type { Flight } from "@/lib/wheel-stack";
import { followersOf, release as releaseHold, type Drawn, type Follower, type Side, type Stage } from "./followers";

/* ---------------------------------------------------------------------------
   THE FINGER ON THE DECK.

   Pages are moved, not replaced: from the moment a touch is read as
   horizontal, the current page and its neighbours follow it one pixel for
   one pixel, and stop, turn back or go on with it. Nothing is decided until
   it lifts; then a spring carries the page on from the finger's own speed,
   and only once it has landed does the address change. That spring is known
   to its end the moment the finger lifts: it is played by the browser's
   compositor (`lib/flight`), at the screen's own rate and whatever else the
   page is doing, and it can still be caught where it is.

   A page at rest is part of the document and scrolls with the window. While
   it moves it is STAGED (`data-moving`, deck.css): fixed on the screen in a
   box of its own that keeps its scroll, so its own fixed and sticky bars stay
   exactly where they are. Both changes happen inside one frame.

   What already uses a horizontal drag keeps it: a map, a field, a slider, a
   row that scrolls sideways, a dialog. A row with an action (`SwipeRow`)
   keeps the side that uncovers its action and gives the other. The stacked
   cards keep the vertical. The screen's sides belong to the system.
   ------------------------------------------------------------------------ */

const TAKEN = [
  "input", "textarea", "select", "[contenteditable=true]", "[role=dialog]", "[role=slider]", "[role=tablist]",
  ".maplibregl-map", "[data-swipe-ignore]:not(.swipe-row)",
].join(",");

function scrollsSideways(from: Element, stop: Element): boolean {
  for (let el: Element | null = from; el && el !== stop; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const overflow = getComputedStyle(el).overflowX;
      if (overflow === "auto" || overflow === "scroll") return true;
    }
  }
  return false;
}

/** Whether the row under the finger wants this side for its own action. */
function rowWants(target: Element, dx: number): boolean {
  const row = target.closest<HTMLElement>(".swipe-row");
  if (!row) return false;
  const opens = getComputedStyle(row).direction === "rtl" ? 1 : -1;
  return row.hasAttribute("data-uncovered") || Math.sign(dx) === opens;
}

export type DeckPage = { key: string; tab: number; path: string };
export type DeckControl = {
  enabled: boolean;
  /** The pages, from left to right as the bar draws them. */
  order: DeckPage[];
  current: string;
  /** Lay out the pages beside the current one now, if they are not yet. */
  ready(): void;
  /** Change the address to that page, and render it before returning. */
  go(key: string): void;
};

export function useDeckGesture(deck: RefObject<HTMLElement>, control: RefObject<DeckControl>) {
  useEffect(() => {
    const root = deck.current;
    /* The whole content area listens: under a short page too. */
    const main = root?.closest("main");
    if (!root || !main) return;

    const paneOf = (key: string) => root.querySelector<HTMLElement>(`:scope > [data-pane="${CSS.escape(key)}"]`);
    const scrollerOf = (pane: HTMLElement) => pane.firstElementChild as HTMLElement;

    let touch: { id: number; x: number; y: number; from: number; start: number; target: Element; claimed: boolean } | null = null;
    let stage: (Stage & { follow: Follower[]; keys: Record<Side, string | null>; written: Map<HTMLElement, Drawn> }) | null = null;
    let x = 0;
    let speed = speedometer();
    /* Let go: where it is going, and the movement being played. Without a
       `run`, it was caught, or is drawn frame by frame. `frame`: the next one
       asked for; or, asleep, `nap`, the timer that will ask for it. */
    let release: { goal: -1 | 0 | 1; frame: number; nap: number; run: Flight | null; place: (ms: number) => number } | null = null;
    const still = () => {
      if (!release) return;
      cancelAnimationFrame(release.frame);
      window.clearTimeout(release.nap);
    };
    let swallow = -Infinity;

    /** Everything that moves, with the current page `x` from its place. */
    const drawnAt = (x: number, side: Side | 0): Drawn[] => {
      const { pane, beside, width, follow } = stage!;
      return [
        { el: pane, transform: `translate3d(${x}px,0,0)` },
        ...([-1, 1] as const).flatMap((s) => (beside[s] ? [{ el: beside[s]!.pane, transform: `translate3d(${x + s * width}px,0,0)` }] : [])),
        ...follow.flatMap((f) => f.at(x, side)),
      ];
    };
    const sideOf = (x: number) => (Math.sign(-x) || 0) as Side | 0;
    const draw = () => {
      if (!stage) return;
      for (const now of drawnAt(x, sideOf(x))) {
        const last = stage.written.get(now.el);
        if (now.transform !== undefined && last?.transform !== now.transform) now.el.style.transform = now.transform;
        if (now.opacity !== undefined && last?.opacity !== now.opacity) now.el.style.opacity = now.opacity === 1 ? "" : String(now.opacity);
        stage.written.set(now.el, now);
      }
    };
    /** Take a movement being played back, where it is on the screen. */
    const land = () => {
      if (!release) return;
      still();
      const { run } = release;
      if (!run) return;
      x = release.place(run.elapsed() * 1000);
      release.run = null;
      draw();
      run.stop();
    };
    /** Nothing of the gesture stays written. */
    const clear = () => {
      if (!stage) return;
      release?.run?.stop();
      stage.written.forEach((_, el) => {
        el.style.transform = "";
        el.style.opacity = "";
      });
      stage.follow.forEach((f) => f.holds.forEach(releaseHold));
      stage = null;
      release = null;
      x = 0;
    };

    /* From the document to the stage: the page keeps its place to the pixel.
       Everything is measured first, then written: the browser works the page
       out once, not at each question. */
    const open = () => {
      const c = control.current!;
      c.ready();
      const at = c.order.findIndex((page) => page.key === c.current);
      const pane = paneOf(c.current)!;
      const here = c.order[at];
      const beside = (side: Side) => {
        const page = c.order[at + side];
        const el = page && paneOf(page.key);
        return el ? { pane: el, tab: page.tab, sameScreen: page.path === here.path } : null;
      };
      const top = window.scrollY, height = main.offsetHeight;
      const drawn: Stage = { width: document.documentElement.clientWidth, pane, tab: here.tab, beside: { [-1]: beside(-1), 1: beside(1) } as Stage["beside"] };
      stage = {
        ...drawn,
        follow: followersOf(drawn),
        keys: { [-1]: c.order[at - 1]?.key ?? null, 1: c.order[at + 1]?.key ?? null } as Record<Side, string | null>,
        written: new Map(),
      };
      x = 0;
      main.style.minHeight = `${height}px`;
      root.dataset.moving = "";
      stage.follow.forEach((f) => f.holds.forEach((el) => { el.dataset.held = ""; }));
      scrollerOf(pane).scrollTop = top;
    };

    /* And back: the page that landed is the document again. */
    const close = (goal: -1 | 0 | 1) => {
      if (!stage) return;
      still();
      const landed = goal ? stage.beside[goal] : null;
      /* Back where it was, perhaps before the landing had time to say so. */
      if (!goal) ([-1, 1] as const).forEach((side) => stage!.beside[side]?.pane.toggleAttribute("inert", true));
      const page = landed?.pane ?? stage.pane;
      const key = goal ? stage.keys[goal] : null;
      const top = scrollerOf(page).scrollTop;
      if (landed && key) {
        document.documentElement.dataset.deckMotion = "";
        control.current!.go(key);
        delete document.documentElement.dataset.deckMotion;
      }
      clear();
      delete root.dataset.moving;
      main.style.minHeight = "";
      window.scrollTo({ top, behavior: "instant" });
    };

    const letGo = (goal: -1 | 0 | 1, pace: number) => {
      if (!stage) return;
      const to = -goal * stage.width;
      if (motionReduced()) return close(goal);
      const path = settle(x, to, pace);
      const start = Number(document.timeline?.currentTime ?? performance.now());
      const { run, duration } = fly(goal, path, start);
      let drawn = 0;
      const step = (now: number) => {
        if (!release) return;
        /* What it goes to can be tapped before it has quite arrived. Told once
           the landing is under way: the browser styles that whole page again
           for it, and the finger that lifts must not wait. */
        if (++drawn === 3) ([-1, 1] as const).forEach((side) => stage!.beside[side]?.pane.toggleAttribute("inert", side !== goal));
        const at = run ? run.elapsed() * 1000 : now - start;
        if (!run) {
          x = path(at).x;
          draw();
        }
        if (at >= duration) return close(goal);
        /* Played by the browser, and everything said: nothing before it lands. */
        const idle = run && drawn >= 3 ? sleepBefore(duration - at) : 0;
        if (idle) release.nap = window.setTimeout(() => { if (release) release.frame = requestAnimationFrame(step); }, idle);
        else release.frame = requestAnimationFrame(step);
      };
      release = { goal, run, place: (ms) => path(ms).x, frame: requestAnimationFrame(step), nap: 0 };
    };

    /** The whole landing at once, every part of it on one clock. */
    const fly = (goal: -1 | 0 | 1, path: ReturnType<typeof settle>, start: number) => {
      const course = plot(path);
      const duration = (course.length - 1) * DECK.sample;
      /* The page showing beside the current one, from here to the end. */
      const side = goal || sideOf(x);
      const samples = keySamples([{ values: course, within: 0.3 }], course.length);
      const frames = samples.map((i) => ({ offset: i / (course.length - 1), drawn: drawnAt(course[i], side) }));
      const parts = frames[0].drawn.flatMap(({ el }, k): Part[] => {
        const key = ({ transform, opacity }: Drawn) => `${transform} ${opacity}`;
        if (frames.every(({ drawn }) => key(drawn[k]) === key(frames[0].drawn[k]))) return [];
        return [{ el, frames: frames.map(({ offset, drawn }) => {
          const { transform, opacity } = drawn[k];
          return { offset, ...(transform !== undefined && { transform: transform || "none" }), ...(opacity !== undefined && { opacity }) };
        }) }];
      });
      return { run: play(parts, duration, start), duration };
    };

    const down = (e: PointerEvent) => {
      if (!e.isTrusted) return;
      if (!e.isPrimary) {
        /* A second finger: two fingers are a pinch, never a page. */
        if (touch && !touch.claimed) touch = null;
        return;
      }
      touch = null;
      const c = control.current;
      if (e.pointerType === "mouse" || !c?.enabled || !(e.target instanceof Element)) return;
      if (release && stage) {
        /* Caught on its way: almost there, it is there; else it stops under
           the finger, and goes on when the finger says nothing. */
        const { goal } = release;
        land();
        if (Math.abs(-goal * stage.width - x) <= DECK.nearly) close(goal);
        else {
          touch = { id: e.pointerId, x: e.clientX, y: e.clientY, from: x, start: -Infinity, target: e.target, claimed: false };
          speed = speedometer();
          return;
        }
      }
      if (e.clientX < GESTURE.edge || e.clientX > window.innerWidth - GESTURE.edge) return;
      if ((window.visualViewport?.scale ?? 1) > 1.01) return;
      if (e.target.closest(TAKEN) || scrollsSideways(e.target, main)) return;
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, from: 0, start: e.clientX, target: e.target, claimed: false };
      speed = speedometer();
    };

    const move = (e: PointerEvent) => {
      if (!touch || e.pointerId !== touch.id || !e.isTrusted) return;
      if (!touch.claimed) {
        const axis = lockAxis(e.clientX - touch.x, e.clientY - touch.y);
        /* A page caught on its way waits for the finger to say where. */
        if (axis === "pending" || (release && axis === "y")) return;
        if (!release && (axis === "y" || rowWants(touch.target, e.clientX - touch.x))) {
          touch = null;
          return;
        }
        touch.claimed = true;
        /* From here, so the page does not jump by what it took to decide. */
        touch.x = e.clientX;
        release = null;
        if (!stage) open();
        /* Whatever was pressed under the finger is let go of. */
        touch.target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: true }));
        try {
          main.setPointerCapture(e.pointerId);
        } catch { /* The pointer is already gone: its last event ends the gesture. */ }
      }
      if (!stage) return;
      const { width, beside } = stage;
      const raw = touch.from + e.clientX - touch.x;
      speed.add(e.clientX, e.timeStamp);
      if (Math.abs(raw) > width && beside[raw < 0 ? 1 : -1]) {
        /* Pulled past a whole page: that page is the current one now. */
        const side: Side = raw < 0 ? 1 : -1;
        close(side);
        open();
        touch.from += side * width;
      }
      x = pageOffset(touch.from + e.clientX - touch.x, stage!.width, stage!.beside[-1] !== null, stage!.beside[1] !== null);
      draw();
    };

    const up = (e: PointerEvent) => {
      if (!touch || e.pointerId !== touch.id || !e.isTrusted) return;
      const { claimed, start } = touch;
      touch = null;
      if (!stage) return;
      if (!claimed) {
        /* Caught and let go: it goes on to where it was going. */
        if (release) letGo(release.goal, 0);
        return;
      }
      swallow = e.timeStamp;
      const left = stage.beside[-1] !== null, right = stage.beside[1] !== null;
      const pace = Math.abs(e.clientX - start) < DECK.thrown ? 0 : speed.read(e.timeStamp);
      const held = x < 0 ? right : left;
      letGo(e.type === "pointercancel" ? 0 : landing(x, pace, stage.width, left, right), held ? pace : 0);
    };

    /* The click some browsers still send after a drag is not a tap. */
    const click = (e: MouseEvent) => {
      if (e.timeStamp - swallow > 60 || !e.detail) return;
      e.preventDefault();
      e.stopPropagation();
    };
    /* Read closer, a page is moved around by the same finger. */
    const zoom = () => root.toggleAttribute("data-zoomed", (window.visualViewport?.scale ?? 1) > 1.01);
    /* Turned, or gone to another app, in the middle of a gesture. */
    const settleNow = () => {
      touch = null;
      close(release?.goal ?? 0);
    };
    const resized = () => {
      if (stage && document.documentElement.clientWidth !== stage.width) settleNow();
    };
    /* The address changed by itself (the system's Back): the router says
       where the page stands, the gesture has nothing left to say. */
    const abandon = () => {
      touch = null;
      if (!stage) return;
      still();
      [stage.pane, stage.beside[-1]?.pane, stage.beside[1]?.pane].forEach((el) => el?.toggleAttribute("inert", el.hasAttribute("data-beside")));
      clear();
      delete root.dataset.moving;
      main.style.minHeight = "";
    };

    const controller = new AbortController();
    const { signal } = controller;
    main.addEventListener("pointerdown", down, { signal });
    main.addEventListener("pointermove", move, { signal });
    main.addEventListener("pointerup", up, { signal });
    main.addEventListener("pointercancel", up, { signal });
    main.addEventListener("click", click, { capture: true, signal });
    root.addEventListener("deck-abandon", abandon, { signal });
    window.addEventListener("resize", resized, { signal });
    document.addEventListener("visibilitychange", settleNow, { signal });
    window.visualViewport?.addEventListener("resize", zoom, { signal });
    return () => {
      controller.abort();
      abandon();
    };
  }, [deck, control]);
}
