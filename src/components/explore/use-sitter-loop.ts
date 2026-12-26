import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

import { attachWheelStack } from "@/lib/wheel-stack";
import { scrolledBy } from "@/lib/on-screen";

/* THE CARD STACK — every stacked card carousel (pet-sitters, animals, and any
   later one) is drawn here and moved by the wheel stack engine
   (`src/lib/wheel-stack.ts`, the global pattern in `ETHALA UI UX STUFF.md`).
   Up to two cards show behind the front one above it, two below it. The
   front card is drawn at its real size — its words at the size they are set,
   its buttons at their full target — and gives way only on a short screen,
   never below `least`. The stack has a first and a last card: it does not
   loop. */
const options = { spread: 0.3, least: 0.86 };

/* Depth, as a function of the distance to the front card (0 = in front).
   One continuous curve for every property, so position, scale, veil and
   stacking always move together, mid-gesture included. */
const LAYERS = 2;
/** Each layer further back shows less of itself than the one before it. */
const reach = (x: number) => (1 - 0.6 ** x) / 0.4;
const depthScale = (x: number) => Math.max(0.5, 1 - x * 0.09);
/** Symmetric falloff: sharp and opaque in front, fading into the ground with
    distance. Drawn as a veil of the ground's colour over the card, not as the
    card's own opacity: a card behind stays solid and hides the one further
    back, instead of letting two layers of words show through each other. */
const depthVeil = (x: number) => Math.min(1, (x / (LAYERS + 0.5)) ** 1.4);
/** Over the last half-layer a card's shadow fades — never its surface, which
    is already fully veiled by then — so it leaves the edge of the stack
    without popping in or out. */
const edgeShade = (x: number) => Math.max(0, Math.min(1, (LAYERS + 0.5 - x) * 2));
/** How far the deepest layer shows beyond the front card, in card heights. */
const peekOf = (layers: number) => options.spread * reach(layers) + depthScale(layers) / 2 - 0.5;

/* The wheel picker's cues while the stack moves, all scaled by its energy
   (0 at rest, so a stack at rest is exactly the stationary stack): a drum
   tilt away from the front, a slight recession, and a deeper shadow lifting
   the front card. */
const MOVING = { tilt: 9, maxTilt: 16, perspective: 1000, recede: 0.035 };

/* Depth and occlusion (App Switcher-like). Every card surface stays fully
   opaque; no card ever fades or crossfades. The stack is one 3D scene
   (`transform-style: preserve-3d` on the list): each card stands at a depth
   (translateZ) that falls with its distance to the front, so the browser
   orders the layers by their geometry rather than by a switched z-index.
   Halfway between two cards they would stand at the same depth: there the
   pair tilts in opposite directions (the hand-over), so their planes cross
   and the line where they meet sweeps across their overlap as the position
   moves — the incoming card slides over the outgoing one progressively,
   top to bottom or back, in either direction and at any speed, and the
   outgoing card slips behind it. A shadow lifts the pair while they cross.
   At rest (on a card) the hand-over is zero and depth alone, without
   perspective, changes nothing on screen. */
const HANDOVER = { reach: 0.4, tilt: 7, sweep: 0.18, lift: 0.5 };
const smooth = (x: number) => x * x * (3 - 2 * x);
/** How far into the hand-over a pair is: 0 outside it, 1 halfway. */
const handover = (f: number) => smooth(Math.max(0, 1 - Math.abs(f - 0.5) / HANDOVER.reach));

/** What the window leaves for a stage starting at `node`: down to the phone's
    navigation, or to the bottom edge. */
export function roomBelow(node: HTMLElement): number {
  const main = node.closest("main");
  const nav = main ? parseFloat(getComputedStyle(main).paddingBottom) : 0;
  return innerHeight - node.getBoundingClientRect().top - scrolledBy(node) - Math.max(12, nav);
}

/** Share of the free height left above the stack: a little less than half,
    so it sits at the optical centre, just above the geometric one. */
const OPTICAL = 0.44;

/**
 * OPTICAL CENTRING (ETHALA 2026) — where the front card's top stands in its
 * stage. The reference is the room from the row above the stage (`from`, the
 * explorer's bar or Mes animaux's toolbar, which start at the same height)
 * down to the bottom, so both views put their cards on one line whatever
 * their rows hold. The stack's real footprint — the front card and the
 * layers showing above and below it — is placed with slightly less free
 * space above than below; the difference grows and shrinks with the window.
 * Never higher than its layers need, never past the bottom.
 */
export function opticalTop(stage: HTMLElement, from: HTMLElement | null, height: number, card: number, around = 0): number {
  const lead = from ? Math.max(0, stage.getBoundingClientRect().top - from.getBoundingClientRect().top) : 0;
  const free = lead + height - (card + 2 * around);
  const ideal = Math.max(0, free) * OPTICAL + around - lead;
  const highest = Math.min(4 + around, Math.max(4, (height - card) / 2));
  const lowest = Math.max(highest, height - card - around - 4);
  return Math.min(lowest, Math.max(highest, ideal));
}

export function useCardStack(
  ids: Set<string>,
  bar: RefObject<HTMLDivElement>,
  visible: boolean,
  restoredCard?: string,
  /** `onPick`: they pressed a card showing behind the front one. Moving
      through the cards (wheel, drag, arrows) tells nobody: it is browsing. */
  events: { onPick?: (id: string) => void } = {},
) {
  const heard = useRef(events);
  useLayoutEffect(() => {
    heard.current = events;
  });
  const list = useRef<HTMLUListElement>(null);
  const active = useRef(restoredCard);
  const navigate = useRef<(row: HTMLElement, focus: boolean) => void>();
  const align = useCallback((row: HTMLElement, focus = false) => navigate.current?.(row, focus), []);

  useLayoutEffect(() => {
    const node = list.current;
    if (!visible || !node || !ids.size) return;
    const cards = Array.from(node.children) as HTMLElement[];
    const n = cards.length;
    const clampIndex = (i: number) => Math.max(0, Math.min(n - 1, i));
    let step = 1, shown = -1, fit = 1;
    let heights = cards.map(() => 0), tallest = 0;
    let painted = new Set<number>(cards.keys());
    let drawnAt = Math.max(0, cards.findIndex(el => el.dataset.rowId === active.current));
    let depth = 1;
    const status = node.nextElementSibling;
    const render = (pos: number, energy: number) => {
      drawnAt = pos;
      const pair = Math.floor(pos), crossing = handover(pos - pair);
      const index = clampIndex(Math.round(pos));
      const next = new Set<number>();
      const from = Math.max(0, Math.floor(pos) - LAYERS - 1);
      const to = Math.min(n - 1, Math.ceil(pos) + LAYERS + 1);
      for (let i = from; i <= to; i++) {
        const el = cards[i];
        const d = i - pos, distance = Math.abs(d);
        if (distance >= LAYERS + 0.5) continue;
        next.add(i);
        /* Placed by its outer edge, not its centre: a shorter card behind is
           moved out by what it lacks, so every layer shows the same band
           whatever the length of its text. */
        const short = (tallest - heights[i]) * fit * depthScale(distance) / 2 * Math.min(1, distance);
        const near = Math.min(1, distance);
        const scale = fit * depthScale(distance) * (1 - energy * MOVING.recede * Math.min(1, distance + 0.4));
        const inPair = i === pair || i === pair + 1;
        const tilt = energy * Math.max(-MOVING.maxTilt, Math.min(MOVING.maxTilt, -d * MOVING.tilt))
          + (inPair ? -Math.sign(d) * HANDOVER.tilt * crossing : 0);
        const drum = Math.abs(tilt) > 0.01 ? ` perspective(${MOVING.perspective}px) rotateX(${tilt.toFixed(2)}deg)` : "";
        /* translateZ comes first in the list, after the card's own
           perspective: it orders the scene and is never drawn larger. */
        const z = -depth * distance;
        el.style.transform = `translate3d(0, calc(-50% + ${Math.sign(d) * (reach(distance) * step + short)}px), ${z ? z.toFixed(2) + "px" : 0})${drum} scale(${scale})`;
        el.style.opacity = "1";
        el.style.setProperty("--depth-veil", String(depthVeil(distance)));
        el.style.setProperty("--stack-shade", String(edgeShade(distance)));
        const lift = Math.max(energy * (1 - near), inPair ? HANDOVER.lift * crossing : 0);
        el.style.setProperty("--stack-lift", lift ? String(lift) : "0");
        el.style.zIndex = String(100 - Math.round(distance * 10));
        el.style.visibility = "visible";
      }
      for (const i of painted) if (!next.has(i)) {
        cards[i].style.visibility = "hidden";
        /* Out of sight in the middle of the stack: left hanging below it, a
           hidden card made the page scroll over nothing. */
        cards[i].style.transform = "translateY(-50%) scale(.1)";
      }
      painted = next;
      if (shown === index) return;
      if (shown >= 0 && cards[shown].contains(document.activeElement)) node.focus({ preventScroll: true });
      shown = index;
      cards.forEach((el, i) => {
        el.inert = i !== index;
        el.toggleAttribute("data-current", i === index);
      });
      if (status) status.textContent = `${cards[index].querySelector("h2")?.textContent}, ${index + 1} / ${n}`;
    };
    const measure = () => {
      heights = cards.map(el => el.offsetHeight);
      const h = tallest = Math.max(...heights);
      const space = roomBelow(node);
      fit = Math.min(1, Math.max(options.least, (space - (n > 1 ? 40 : 8)) / h));
      const card = h * fit;
      const height = Math.ceil(Math.max(card + (n > 1 ? 40 : 8), space));
      node.style.height = height + "px";
      /* What shows of the cards behind: nothing for one or two, one layer
         for three, both layers from four. The front card is never pushed
         aside for them — on a short window the layers draw closer together
         instead, so the whole stack stays inside its column. */
      const layers = n >= 4 ? LAYERS : n > 2 ? 1 : 0;
      const room = Math.max(0, (height - card) / 2 - 4);
      let spread = options.spread;
      if (layers && card * peekOf(layers) > room) {
        spread = Math.max(.12, (room / card + .5 - depthScale(layers) / 2) / reach(layers));
      }
      step = Math.max(16, card * spread);
      /* Depth per card: enough that, while the pair is tilted, the line where
         their planes meet crosses their whole overlap within `sweep` of the
         halfway point. */
      const overlap = Math.max(24, card * depthScale(0.5) - 2 * reach(0.5) * step);
      depth = Math.sin((HANDOVER.tilt * Math.PI) / 180) * overlap / (2 * HANDOVER.sweep);
      const above = layers ? card * (spread * reach(layers) + depthScale(layers) / 2 - .5) : 0;
      node.style.setProperty("--loop-center", `${Math.round(card / 2 + opticalTop(node, bar.current, height, card, Math.max(0, above)))}px`);
      engine?.redraw();
    };

    let engine: ReturnType<typeof attachWheelStack> | null = null;
    render(drawnAt, 0);
    engine = attachWheelStack({
      node,
      count: n,
      /* One card per layer step of pointer travel: the card under the finger
         keeps pace with it. */
      step: () => step,
      /* A card is drawn `reach(d)` steps out, plus what it lacks of the
         tallest card (`short`, as in `render`): the pointer moves it through
         exactly that, so it stays under the finger. */
      shown: (d, card) => {
        const i = clampIndex(card);
        return reach(d) + ((tallest - heights[i]) * fit * depthScale(d) / 2 * Math.min(1, d)) / step;
      },
      start: drawnAt,
      render,
      onTarget: index => { active.current = cards[index].dataset.rowId; },
      onSettle: (index, focus) => {
        active.current = cards[index].dataset.rowId;
        if (focus) cards[index].querySelector<HTMLButtonElement>("h2 button")?.focus({ preventScroll: true });
      },
    });
    navigate.current = (row, focus) => {
      const i = cards.indexOf(row);
      if (i >= 0) engine?.goTo(i, { focus });
    };

    /* The cards behind are inert: a press on what shows of one lands on the
       list, and brings that card to the front. (A press that caught a moving
       stack never gets here: the engine swallows that click.) */
    const click = (e: MouseEvent) => {
      if (e.target !== node || !e.detail || n < 2) return;
      const front = clampIndex(Math.round(drawnAt));
      /* The nearest layer first: the card showing on top at that point. */
      const behind = [...painted].filter(i => i !== front)
        .sort((a, b) => Math.abs(a - drawnAt) - Math.abs(b - drawnAt));
      const hit = behind.find(i => {
        const r = cards[i].getBoundingClientRect();
        return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      });
      if (hit === undefined) return;
      engine?.goTo(hit);
      heard.current.onPick?.(cards[hit].dataset.rowId!);
    };
    const controller = new AbortController();
    node.addEventListener("click", click, { capture: true, signal: controller.signal });
    window.addEventListener("resize", measure, { signal: controller.signal });
    const resize = new ResizeObserver(measure);
    if (bar.current) resize.observe(bar.current);
    cards.forEach(el => resize.observe(el));
    measure();
    return () => {
      controller.abort();
      resize.disconnect();
      engine?.destroy();
      navigate.current = undefined;
    };
  }, [bar, ids, visible]);

  return { list, align, active };
}

/** The first stack's name, kept so existing screens need no change. */
export const useSitterLoop = useCardStack;
