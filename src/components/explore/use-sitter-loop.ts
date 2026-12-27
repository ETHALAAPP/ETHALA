import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

import { keySamples, play } from "@/lib/flight";
import { attachWheelStack, courseTime } from "@/lib/wheel-stack";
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

/* Which card lies on which. The stack is FLAT: cards are ordered by their
   distance to the front and nothing else (`z-index`), so halfway between two
   cards the one arriving is on top at once, whole — never cut along an edge
   where two planes would cross. Around that moment the pair leans in opposite
   directions and a shadow lifts it (the hand-over); at rest it is zero. */
const HANDOVER = { reach: 0.4, tilt: 7, lift: 0.5 };
const smooth = (x: number) => x * x * (3 - 2 * x);
/** How far into the hand-over a pair is: 0 outside it, 1 halfway. */
const handover = (f: number) => smooth(Math.max(0, 1 - Math.abs(f - 0.5) / HANDOVER.reach));

/** More cards than this in one movement are drawn frame by frame instead: each
    is a layer of its own, and a phone has room for only so many. */
const MOST_IN_FLIGHT = 9;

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

/** Every card of a stack is drawn behind the others until the stack says
    which one is in front: told afterwards, all of them were styled twice as
    the screen opened. (React 18 writes `inert` as is.) */
export const BEHIND = { inert: "" } as Record<string, string>;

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
    let drawnAt = Math.max(0, cards.findIndex(el => el.dataset.rowId === active.current));
    /* The card the stack is going to; the one in front while it is held. */
    let goal = drawnAt;
    const status = node.nextElementSibling;

    /* A card moves by its own transform; its veil and its lift are two empty
       layers of it (`StackLayers`) whose opacity alone changes. Nothing is
       written that did not change, and nothing inside a card — its words, its
       picture, its buttons — is ever styled, laid out or painted again. */
    const veils = cards.map(el => el.querySelector<HTMLElement>(":scope > .stack-veil"));
    const lifts = cards.map(el => el.querySelector<HTMLElement>(":scope > .stack-lift"));
    /* A card kept from the results before (a filter, a new list) can have been
       left hidden at the back of them: it says so itself. */
    const written = cards.map(el => ({ transform: "", opacity: "", veil: "", lift: "", order: "", on: el.style.visibility !== "hidden" }));

    /** How card `i` is drawn when the stack is at `pos`. */
    const place = (i: number, pos: number, energy: number) => {
      const d = i - pos, distance = Math.abs(d), near = Math.min(1, distance);
      const pair = Math.floor(pos), inPair = i === pair || i === pair + 1;
      const crossing = inPair ? handover(pos - pair) : 0;
      /* Placed by its outer edge, not its centre: a shorter card behind is
         moved out by what it lacks, so every layer shows the same band
         whatever the length of its text. */
      const short = (tallest - heights[i]) * fit * depthScale(distance) / 2 * near;
      const alpha = edgeShade(distance);
      return {
        y: Math.sign(d) * (reach(distance) * step + short),
        scale: fit * depthScale(distance) * (1 - energy * MOVING.recede * Math.min(1, distance + 0.4)),
        tilt: energy * Math.max(-MOVING.maxTilt, Math.min(MOVING.maxTilt, -d * MOVING.tilt)) - Math.sign(d) * HANDOVER.tilt * crossing,
        /* Leaving the back of the stack, a card takes its shadow with it. The
           veil gives back what the card's own fading would take from its
           surface: that one still follows `depthVeil`. */
        alpha,
        veil: alpha > 0.001 ? Math.max(0, 1 - (1 - depthVeil(distance)) / alpha) : 1,
        lift: Math.max(energy * (1 - near), HANDOVER.lift * crossing),
      };
    };
    type Place = ReturnType<typeof place>;
    const lean = (tilt: number) => ` perspective(${MOVING.perspective}px) rotateX(${tilt.toFixed(2)}deg)`;
    const transformOf = ({ y, scale, tilt }: Place, always = false) =>
      `translate3d(0, calc(-50% + ${y.toFixed(2)}px), 0)${always || Math.abs(tilt) > 0.01 ? lean(tilt) : ""} scale(${scale.toFixed(4)})`;
    const alphaOf = (value: number) => String(Math.round(value * 1000) / 1000);

    const reaches = (pos: number): [number, number] =>
      [Math.max(0, Math.ceil(pos - LAYERS - 0.5)), Math.min(n - 1, Math.floor(pos + LAYERS + 0.5))];

    const show = (i: number, on: boolean) => {
      if (written[i].on === on) return;
      written[i].on = on;
      cards[i].style.visibility = on ? "visible" : "hidden";
      /* Out of sight in the middle of the stack: left hanging below it, a
         hidden card made the page scroll over nothing. */
      if (!on) cards[i].style.transform = written[i].transform = "translateY(-50%) scale(.1)";
    };
    /** Nearest to the front, highest. */
    const order = (pos: number) => {
      const [from, to] = reaches(pos);
      const byDistance = Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k)
        .sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos) || b - a);
      byDistance.forEach((i, rank) => {
        const z = String(100 - rank);
        if (written[i].order !== z) cards[i].style.zIndex = written[i].order = z;
      });
    };
    /** The card that answers: the only one that can be pressed, and the one
        announced. It changes once the stack is on its way to it and it is the
        front one — not at every card a finger runs past. */
    const front = (pos: number, held: boolean) => {
      const index = clampIndex(Math.round(pos));
      if (shown === index || held || (shown >= 0 && index !== goal)) return;
      if (shown >= 0 && cards[shown].contains(document.activeElement)) node.focus({ preventScroll: true });
      /* The cards are born inert (`BEHIND`): only what differs is written. */
      if (shown < 0) cards.forEach((el, i) => { if (i !== index) { if (!el.inert) el.inert = true; el.removeAttribute("data-current"); } });
      else {
        cards[shown].inert = true;
        cards[shown].removeAttribute("data-current");
      }
      cards[index].inert = false;
      cards[index].setAttribute("data-current", "");
      shown = index;
      if (status) status.textContent = `${cards[index].querySelector("h2")?.textContent}, ${index + 1} / ${n}`;
    };

    const render = (pos: number, energy: number, held = false) => {
      drawnAt = pos;
      const [from, to] = reaches(pos);
      for (let i = 0; i < n; i++) {
        if (i < from || i > to) {
          show(i, false);
          continue;
        }
        const at = place(i, pos, energy), last = written[i];
        const transform = transformOf(at), opacity = alphaOf(at.alpha), veil = alphaOf(at.veil), lift = alphaOf(at.lift);
        if (last.transform !== transform) cards[i].style.transform = last.transform = transform;
        if (last.opacity !== opacity) cards[i].style.opacity = last.opacity = opacity;
        if (veils[i] && last.veil !== veil) veils[i]!.style.opacity = last.veil = veil;
        if (lifts[i] && last.lift !== lift) lifts[i]!.style.opacity = last.lift = lift;
        show(i, true);
      }
      order(pos);
      front(pos, held);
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
      /* The rest of the movement at once: every card it brings into view has
         its own course, sampled closely enough that no edge is ever more than
         a third of a pixel from where the engine puts it. */
      fly: (course, start) => {
        const [from] = reaches(Math.min(...course.pos)), [, to] = reaches(Math.max(...course.pos));
        if (to - from >= MOST_IN_FLIGHT) return null;
        const flying = Array.from({ length: to - from + 1 }, (_, k) => {
          const i = from + k;
          return { i, places: course.pos.map((pos, at) => place(i, pos, course.energy[at])) };
        });
        const half = Math.max(1, tallest) / 2;
        const samples = keySamples(flying.flatMap(({ places }) => [
          { values: places.map(p => p.y), within: 0.35 },
          { values: places.map(p => p.scale), within: 0.35 / half },
          { values: places.map(p => p.tilt), within: 0.12 },
          { values: places.map(p => p.alpha), within: 0.012 },
          { values: places.map(p => p.veil), within: 0.012 },
          { values: places.map(p => p.lift), within: 0.015 },
        ]), course.pos.length);
        const end = course.pos.length - 1;
        const parts = flying.flatMap(({ i, places }) => {
          const frames = (draw: (p: Place) => Keyframe) => samples.map(at => ({ offset: at / end, ...draw(places[at]) }));
          /* A layer that does not change is written once, not played. */
          const layer = (key: "veil" | "lift", el: HTMLElement | null) => {
            if (!el) return [];
            if (places.some(p => Math.abs(p[key] - places[0][key]) > 0.004)) return [{ el, frames: frames(p => ({ opacity: alphaOf(p[key]) })) }];
            el.style.opacity = written[i][key] = alphaOf(places[0][key]);
            return [];
          };
          show(i, true);
          return [
            { el: cards[i], frames: frames(p => ({ transform: transformOf(p, true), opacity: alphaOf(p.alpha) })) },
            ...layer("veil", veils[i]),
            ...layer("lift", lifts[i]),
          ];
        });
        return play(parts, courseTime(course) * 1000, start);
      },
      follow: pos => {
        drawnAt = pos;
        order(pos);
        front(pos, false);
      },
      onTarget: index => {
        goal = index;
        active.current = cards[index].dataset.rowId;
      },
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
      const ahead = clampIndex(Math.round(drawnAt));
      /* The nearest layer first: the card showing on top at that point. */
      const behind = cards.map((_, i) => i).filter(i => i !== ahead && written[i].on)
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
