import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { flushSync } from "react-dom";

import { NEAR, heaviest, nextCards } from "@/lib/card-window";
import { keySamples, play } from "@/lib/flight";
import { whenIdle } from "@/lib/idle";
import { performanceTier } from "@/lib/performance";
import { attachWheelStack, courseAt, courseTime, type Course, type Flight } from "@/lib/wheel-stack";
import { drawLift } from "./lift-shadow";
import { scrolledBy } from "@/lib/on-screen";

/* THE CARD STACK — every stacked card carousel (pet-sitters, animals, and any
   later one) is drawn here and moved by the wheel stack engine
   (`src/lib/wheel-stack.ts`, the global pattern in `ETHALA UI UX STUFF.md`).
   Up to two cards show behind the front one above it, two below it. The
   front card is drawn at its real size — its words at the size they are set,
   its buttons at their full target — and gives way only on a short screen,
   never below `least`. The stack has a first and a last card: it does not
   loop.
   Only the cards near the front exist (`src/lib/card-window.ts`); the others
   are counted, and made as the stack comes near them. */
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

/* READY FOR THE NEXT SWIPE — on a touch screen that can afford it, a stack that
   has just moved keeps painted what the next movement will show
   (`data-ready`, `explore-row.css`): the second swipe answers the finger twice
   as soon. At opacity 0, or hidden, the browser keeps no picture of a layer;
   at `UNSEEN` it is drawn, and seen by nobody.
   Only for `LINGER` (ms). Still, the stack is as light as it looks: with all
   this painted under it, opening a card froze twice as long. */
const LINGER = 1200;
/** A card this far past the stack's edge (layers) waits there, drawn: one on
    each side. Each is several megabytes of pictures, and past what the browser
    allows a page it drops some and paints them again, which is what this is
    here to avoid. */
const WAITING = 0.5;
const UNSEEN = "0.001";

/** Cards in the air at once: each is a layer of its own, and a phone has room
    for only so many. A throw that passes more takes each on `SOON` (seconds)
    before it shows, and lets it go once it is past. */
const MOST_IN_FLIGHT = 9;
const SOON = 0.1;

/** The whole stack is laid out by its tallest card, wherever that one is: this
    many of those with the most to say are always there to be measured. */
const HEAVY = 2;
/** Sent further than this (a pin on the map), the stack passes more than a
    hundred cards a second, each for less than a frame. Those are not made: the
    ones it leaves stand in for them, and its real cards are there where it
    slows down enough to be read. A throw never goes so fast. */
const FAR = 16;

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

/** What the stack is told of its cards: one id each, in order, and how much it
    has to say (`HEAVY`). Another list is another stack: it is laid out again. */
export type StackOf = { ids: readonly string[]; weights: readonly number[] };

export function useCardStack(
  { ids, weights }: StackOf,
  list: RefObject<HTMLUListElement>,
  bar: RefObject<HTMLDivElement>,
  /** The card in front, by its id: where the stack starts, and where it is. */
  active: MutableRefObject<string | undefined>,
  /** They pressed a card showing behind the front one. Moving through the
      cards (wheel, drag, arrows) tells nobody: it is browsing. */
  onPick?: (id: string) => void,
) {
  const heard = useRef(onPick);
  useLayoutEffect(() => {
    heard.current = onPick;
  });
  const navigate = useRef<(id: string, focus: boolean) => void>();
  const align = useCallback((id: string, focus = false) => navigate.current?.(id, focus), []);

  /* The cards there are. At first those in sight, which is all a screen has to
     wait for; the ones near them follow while nothing else is going on. */
  const heavy = useMemo(() => heaviest(weights, HEAVY), [weights]);
  const first = useMemo(() => {
    const at = Math.max(0, ids.indexOf(active.current ?? ""));
    return nextCards(heavy, { n: ids.length, centres: [at], must: [at - LAYERS, at + LAYERS], keep: heavy, trim: true }) ?? heavy;
  }, [ids, heavy, active]);
  const [made, setMade] = useState({ ids, cards: first });
  const there = made.ids === ids ? made.cards : first;
  const adopt = useRef<() => void>();

  useLayoutEffect(() => {
    const node = list.current, n = ids.length;
    if (!node || !n) return;
    const clampIndex = (i: number) => Math.max(0, Math.min(n - 1, i));
    const indexOf = new Map(ids.map((id, i) => [id, i]));
    let step = 1, shown = -1, fit = 1, tallest = 0;
    let drawnAt = Math.max(0, indexOf.get(active.current ?? "") ?? 0);
    /* The card the stack is going to; the one in front while it is held. */
    let goal = drawnAt;
    const status = node.nextElementSibling;
    /* A touch screen shows no lift (`explore-row.css`): nothing is written on
       it, and nothing played. */
    const touch = window.matchMedia("(pointer: coarse)");
    const readies = n > 1 && performanceTier() === "full" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    let ready = false, lifted = false;

    /* A card moves by its own transform; its face, its veil and its lift
       (`StackLayers`) are three layers of it whose opacity alone changes.
       Never the card's own: the browser would have to draw the three on a
       surface apart, at every frame, before it could fade them as one.
       Nothing is written that did not change, and nothing inside a card — its
       words, its picture, its buttons — is ever styled, laid out or painted
       again. */
    const layer = <T extends HTMLElement>(el: HTMLElement, name: string) => el.querySelector<T>(`:scope > ${name}`);
    const liftOf = (el: HTMLElement) => (touch.matches ? null : layer<HTMLCanvasElement>(el, ".stack-lift"));
    const take = (el: HTMLElement, i: number) => {
      /* A card kept from the results before (a filter, a new list) can have
         been left unseen at the back of them: it says so itself. */
      const drawn = el.style.opacity !== "0";
      return {
        i, el, face: layer(el, ".sitter-sheet"), veil: layer(el, ".stack-veil"), lift: liftOf(el),
        written: { transform: "", face: "", veil: "", lift: "", order: "", drawn, on: drawn, away: el.style.visibility === "hidden" },
      };
    };
    type Card = ReturnType<typeof take>;
    /** The cards there are, by their place in the collection. */
    const cards = new Map<number, Card>();
    /** How tall each one seen so far is. */
    const heights = new Map<number, number>();
    const heightOf = (i: number) => heights.get(i) ?? tallest;

    /** How a card is drawn at place `i` when the stack is at `pos`. */
    const place = (i: number, height: number, pos: number, energy: number) => {
      const d = i - pos, distance = Math.abs(d), near = Math.min(1, distance);
      const pair = Math.floor(pos), inPair = i === pair || i === pair + 1;
      const crossing = inPair ? handover(pos - pair) : 0;
      /* Placed by its outer edge, not its centre: a shorter card behind is
         moved out by what it lacks, so every layer shows the same band
         whatever the length of its text. */
      const short = (tallest - height) * fit * depthScale(distance) / 2 * near;
      /* Leaving the back of the stack, a card takes its shadow with it
         (`edgeShade`). Of its surface, `seen` shows through the veil. Written
         on the two layers so that they come to exactly what the pair would be,
         faded as one: the veil covers, the face gives what is left. */
      const alpha = edgeShade(distance), seen = Math.min(alpha, 1 - depthVeil(distance)), veil = alpha - seen;
      return {
        y: Math.sign(d) * (reach(distance) * step + short),
        scale: fit * depthScale(distance) * (1 - energy * MOVING.recede * Math.min(1, distance + 0.4)),
        tilt: energy * Math.max(-MOVING.maxTilt, Math.min(MOVING.maxTilt, -d * MOVING.tilt)) - Math.sign(d) * HANDOVER.tilt * crossing,
        face: veil < 1 ? seen / (1 - veil) : 0,
        veil,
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

    const kept = (value: string) => (ready && value === "0" ? UNSEEN : value);
    const write = ({ el, face, veil, lift, written: last }: Card, at: Place, unseen = false) => {
      const transform = transformOf(at), lifts = kept(alphaOf(at.lift));
      const shows = unseen ? UNSEEN : kept(alphaOf(at.face)), covers = unseen ? UNSEEN : kept(alphaOf(at.veil));
      if (last.transform !== transform) el.style.transform = last.transform = transform;
      if (face && last.face !== shows) face.style.opacity = last.face = shows;
      if (veil && last.veil !== covers) veil.style.opacity = last.veil = covers;
      if (lift && last.lift !== lifts) lift.style.opacity = last.lift = lifts;
    };
    const show = (card: Card, on: boolean, pos = card.i) => {
      const { i, el, written } = card;
      const d = i - pos, waits = !on && ready && Math.abs(d) <= LAYERS + 0.5 + WAITING;
      written.on = on;
      /* Waiting where it will come in, under all the others. */
      if (waits) {
        write(card, place(i, heightOf(i), i - Math.sign(d) * (LAYERS + 0.5), 0), true);
        if (written.order !== "0") el.style.zIndex = written.order = "0";
      }
      if (written.drawn === (on || waits)) return;
      written.drawn = on || waits;
      /* The card's own opacity, whole or none: nothing it holds is styled
         again, and at 0 none of it is painted. */
      el.style.opacity = on || waits ? "" : "0";
      if (written.away) el.style.visibility = "";
      written.away = false;
    };
    /** A card the next swipe does not need is put away altogether: it keeps
        nothing on the graphics card. All it holds is styled again for it, now
        and as it comes back: so one at a time, when the page is free, and
        never those a finger brings in first. */
    const putAway = () => {
      const card = [...cards.values()].find(({ i, written }) => !written.drawn && !written.away && Math.abs(i - goal) > LAYERS + 1);
      if (!card) return false;
      card.el.style.visibility = "hidden";
      return (card.written.away = true);
    };

    /* ------------------------------------------- which cards there are */
    /** First and last card in sight, a whole flight included. */
    let sight = reaches(drawnAt);
    /** Sent far: what stands in for the cards it runs past, by their place. */
    let passing: Map<number, Card> | null = null;
    /** `align` can be asked while React is putting a screen up, which cannot
        be made to draw at once: the cards then come right after it. */
    let asked = false;
    let drawing = false;
    const make = (next: number[] | null) => {
      if (!next) return false;
      if (asked) setMade({ ids, cards: next });
      else flushSync(() => setMade({ ids, cards: next }));
      return true;
    };
    const ask = (centres: number[], trim = true) => nextCards([...cards.keys()], {
      n, centres, must: passing ? null : sight, keep: shown < 0 ? heavy : [...heavy, shown], trim,
    });
    /** Before the stack is drawn at `pos`: what shows is there, and no more is
        made in a frame. The next ones come between two of them (`supply`,
        `prepare`). */
    const provide = (pos: number) => {
      const [from, to] = sight;
      if (passing) {
        const arriving = Math.abs(goal - pos) <= NEAR + LAYERS + 0.5;
        let more = true;
        while (more) more = make(ask([goal], false)) && arriving && !asked;
        return;
      }
      let missing = false;
      for (let i = from; i <= to && !missing; i++) missing = !cards.has(i);
      if (missing) make(ask([pos, goal]));
    };
    /** The rest of them, and what they replace, one at a time, whenever the
        page is free. */
    let preparing: (() => void) | null = null;
    const prepare = () => {
      preparing ??= whenIdle(() => {
        preparing = null;
        if (passing || air || node.matches("[data-dragging]")) return;
        if (make(ask([goal])) || putAway()) prepare();
      });
    };

    /* ------------------------------------------------------ in the air */
    /** The movement being played, and the cards in it: each has its own part
        of the course, from the edge it comes in by to the one it leaves by,
        where nothing of it shows. */
    let air: { course: Course; start: number; now: () => number; crew: Map<Card, Flight> } | null = null;
    /** One card's part, sampled closely enough that no edge is ever more than
        a third of a pixel from where the engine puts it. */
    const ride = (card: Card, { course, start }: NonNullable<typeof air>) => {
      const { i } = card, height = heightOf(i), edge = LAYERS + 0.5, end = course.pos.length - 1;
      const near = (pos: number) => Math.abs(i - pos) <= edge;
      const from = Math.max(0, course.pos.findIndex(near) - 1);
      let to = end;
      while (to > from && !near(course.pos[to])) to--;
      to = Math.min(end, to + 1);
      const places = course.pos.slice(from, to + 1)
        .map((pos, at) => place(i, height, i - Math.max(-edge, Math.min(edge, i - pos)), course.energy[from + at]));
      const samples = keySamples([
        { values: places.map(p => p.y), within: 0.35 },
        { values: places.map(p => p.scale), within: 0.35 / (Math.max(1, tallest) / 2) },
        { values: places.map(p => p.tilt), within: 0.12 },
        { values: places.map(p => p.face), within: 0.012 },
        { values: places.map(p => p.veil), within: 0.012 },
        { values: places.map(p => p.lift), within: 0.015 },
      ], places.length);
      const frames = (draw: (p: Place) => Keyframe) => {
        const all = samples.map(at => ({ offset: (from + at) / end, ...draw(places[at]) }));
        if (from) all.unshift({ ...all[0], offset: 0 });
        if (to < end) all.push({ ...all[all.length - 1], offset: 1 });
        return all;
      };
      /* A layer that does not change is written once, not played. */
      const played = (key: "face" | "veil" | "lift") => {
        const el = card[key];
        if (!el) return [];
        if (places.some(p => Math.abs(p[key] - places[0][key]) > 0.004)) return [{ el, frames: frames(p => ({ opacity: kept(alphaOf(p[key])) })) }];
        el.style.opacity = card.written[key] = kept(alphaOf(places[0][key]));
        return [];
      };
      show(card, true);
      return play([{ el: card.el, frames: frames(p => ({ transform: transformOf(p, true) })) }, ...played("face"), ...played("veil"), ...played("lift")],
        courseTime(course) * 1000, start)!;
    };
    /** Who is in it now: all it has left to show, or what shows soon. */
    const board = () => {
      if (!air) return;
      const { course, crew } = air, t = air.now();
      const span = (left: number[]) => [reaches(Math.min(...left))[0], reaches(Math.max(...left))[1]];
      let [from, to] = span(course.pos.slice(Math.min(course.pos.length - 1, Math.floor(t / course.dt))));
      if (to - from >= MOST_IN_FLIGHT) [from, to] = span([courseAt(course, t).pos, courseAt(course, t + SOON).pos]);
      for (const card of cards.values()) {
        const flies = card.i >= from && card.i <= to, flight = crew.get(card);
        if (flies && !flight) crew.set(card, ride(card, air));
        if (flies) continue;
        show(card, false, drawnAt);
        flight?.stop();
        crew.delete(card);
      }
    };
    /** The cards a throw comes to. */
    const nextToCome = () => {
      if (!air) return null;
      const { course } = air, at = courseAt(course, air.now()).pos, end = course.pos[course.pos.length - 1];
      const way = Math.sign(end - at);
      return nextCards([...cards.keys()], {
        n, centres: [at, end], must: null, route: [at - way / 2, end + way * LAYERS], keep: shown < 0 ? heavy : [...heavy, shown], trim: true,
      });
    };
    /** Only the front card answers. The cards are born inert (`BEHIND`): the one
        in front stops being so, then the one that was is again. */
    const answer = () => {
      const wrong = (card?: Card) => card && card.el.inert === (card.i === shown);
      const card = [cards.get(shown), ...cards.values()].find(wrong);
      if (card) card.el.inert = !card.el.inert;
      return Boolean(card);
    };
    /** What a movement has done while it runs, one thing at a time: the cards it
        comes to, then the one that answers. */
    let coming = 0;
    const supply = () => {
      window.clearTimeout(coming);
      if (make(nextToCome()) || answer()) coming = window.setTimeout(supply);
    };

    /** The card drawn at place `i`: its own, or the one that stands in. */
    const cardAt = (i: number): Card | undefined => {
      const own = cards.get(i);
      if (own || !passing) return own;
      const standing = passing.get(i);
      if (standing) return standing;
      const busy = new Set(passing.values());
      for (const card of cards.values()) {
        if (busy.has(card) || (card.i >= sight[0] && card.i <= sight[1]) || Math.abs(card.i - goal) <= NEAR) continue;
        passing.set(i, card);
        return card;
      }
      return undefined;
    };
    /** Every card in sight, with its place. */
    const inSight = () => {
      passing?.forEach((_, i) => { if (i < sight[0] || i > sight[1]) passing!.delete(i); });
      return Array.from({ length: Math.max(0, sight[1] - sight[0] + 1) }, (_, k) => ({ i: sight[0] + k, card: cardAt(sight[0] + k)! }))
        .filter(({ card }) => card);
    };

    /** Nearest to the front, highest. */
    const order = (pos: number) => {
      const [from, to] = reaches(pos);
      inSight().filter(({ i }) => i >= from && i <= to)
        .sort((a, b) => Math.abs(a.i - pos) - Math.abs(b.i - pos) || b.i - a.i)
        .forEach(({ card: { el, written } }, rank) => {
          const z = String(100 - rank);
          if (written.order !== z) el.style.zIndex = written.order = z;
        });
    };
    /** The card that answers: the only one that can be pressed, and the one
        announced. It changes once the stack is on its way to it and it is the
        front one — not at every card a finger runs past. */
    const front = (pos: number, held: boolean) => {
      const index = clampIndex(Math.round(pos)), card = cards.get(index), before = cards.get(shown);
      if (!card || shown === index || held || (shown >= 0 && index !== goal)) return;
      if (before?.el.contains(document.activeElement)) node.focus({ preventScroll: true });
      (shown < 0 ? [...cards.values()] : before ? [before] : []).forEach((other) => other.el.removeAttribute("data-current"));
      card.el.setAttribute("data-current", "");
      shown = index;
      /* All that a card holds is styled again for it: never in the frame that
         has a movement to show. */
      if (air) {
        window.clearTimeout(coming);
        coming = window.setTimeout(supply);
      } else while (answer());
      if (status) status.textContent = `${card.el.querySelector("h2")?.textContent}, ${index + 1} / ${n}`;
    };

    /** Ready from now, for a while. */
    let lingering = 0;
    const keep = (on: boolean) => {
      if (ready === on) return;
      ready = on;
      node.toggleAttribute("data-ready", on);
      render(drawnAt, 0);
    };
    const linger = () => {
      window.clearTimeout(lingering);
      keep(true);
      lingering = window.setTimeout(() => {
        /* Taken again meanwhile: it says so itself when it is still. */
        if (!node.matches("[data-moving], [data-dragging]")) keep(false);
      }, LINGER);
    };
    /** The shadows, before the first movement that shows them. */
    const lift = (which: Iterable<Card> = cards.values()) => {
      lifted = true;
      if (touch.matches) return;
      const { el, face } = cards.values().next().value as Card;
      const width = el.offsetWidth, radius = face ? parseFloat(getComputedStyle(face).borderTopLeftRadius) || 0 : 0;
      for (const card of which) if (card.lift) drawLift(card.lift, width, heightOf(card.i), radius);
    };
    const render = (pos: number, energy: number, held = false) => {
      drawnAt = pos;
      sight = reaches(pos);
      if (held) passing = null;
      drawing = true;
      provide(pos);
      drawing = false;
      if (energy && !lifted) lift();
      const seen = inSight(), drawn = new Set(seen.map(({ card }) => card));
      for (const card of cards.values()) if (!drawn.has(card)) show(card, false, pos);
      for (const { i, card } of seen) {
        write(card, place(i, heightOf(card.i), pos, energy));
        show(card, true);
      }
      order(pos);
      front(pos, held);
    };

    /* ---------------------------------------------------------- layout */
    /** The room there is: another one, and the stack is laid out again. */
    let room = "";
    const layOut = () => {
      const h = tallest = Math.max(...heights.values());
      if (lifted) lift();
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
      const free = Math.max(0, (height - card) / 2 - 4);
      let spread = options.spread;
      if (layers && card * peekOf(layers) > free) {
        spread = Math.max(.12, (free / card + .5 - depthScale(layers) / 2) / reach(layers));
      }
      step = Math.max(16, card * spread);
      const above = layers ? card * (spread * reach(layers) + depthScale(layers) / 2 - .5) : 0;
      node.style.setProperty("--loop-center", `${Math.round(card / 2 + opticalTop(node, bar.current, height, card, Math.max(0, above)))}px`);
      engine?.redraw();
    };
    /** The cards there are, or what stands around them, may have another size. */
    const measure = () => {
      const now = [...cards.values()].map(({ i, el }) => [i, el.offsetHeight] as const);
      const around = [node.offsetWidth, roomBelow(node), bar.current ? node.getBoundingClientRect().top - bar.current.getBoundingClientRect().top : 0].join();
      const same = now.every(([i, height]) => heights.get(i) === height);
      if (same && around === room) return;
      /* Other words, another width: what was known of the cards that are gone
         says nothing of them any more. */
      if (!same) {
        heights.clear();
        now.forEach(([i, height]) => heights.set(i, height));
      }
      room = around;
      layOut();
    };
    const resize = new ResizeObserver(measure);
    /** A card taller than all those seen so far changes the layout: once the
        stack is still, never under a finger. */
    const outgrown = () => Math.max(...heights.values()) > tallest && !node.matches("[data-moving], [data-dragging]");

    /** The cards React has just made or let go of. */
    const adoptCards = () => {
      const now = new Set<number>(), born: Card[] = [];
      for (const el of node.children as HTMLCollectionOf<HTMLElement>) {
        const i = indexOf.get(el.dataset.rowId ?? "")!;
        now.add(i);
        if (cards.get(i)?.el === el) continue;
        const card = take(el, i);
        cards.set(i, card);
        born.push(card);
      }
      cards.forEach(({ el }, i) => {
        if (now.has(i)) return;
        resize.unobserve(el);
        cards.delete(i);
      });
      if (!born.length) return;
      if (engine) born.forEach((card) => show(card, false, drawnAt));
      born.forEach(({ i, el }) => heights.set(i, el.offsetHeight));
      /* Only the cards near the front exist: each says which one it is, and
         of how many. */
      born.forEach(({ i, el }) => {
        el.setAttribute("aria-posinset", String(i + 1));
        el.setAttribute("aria-setsize", String(n));
        resize.observe(el);
      });
      if (!engine) return;
      if (lifted) lift(born);
      if (outgrown()) return layOut();
      if (drawing) return;
      /* A card that came late takes its place among the others, and the front
         if it is the one. */
      if (air) {
        board();
        order(drawnAt);
        return front(drawnAt, false);
      }
      if (born.some(({ i }) => i >= sight[0] && i <= sight[1])) render(drawnAt, 0);
    };

    let engine: ReturnType<typeof attachWheelStack> | null = null;
    adoptCards();
    engine = attachWheelStack({
      node,
      count: n,
      /* One card per layer step of pointer travel: the card under the finger
         keeps pace with it. */
      step: () => step,
      /* A card is drawn `reach(d)` steps out, plus what it lacks of the
         tallest card (`short`, as in `render`): the pointer moves it through
         exactly that, so it stays under the finger. */
      shown: (d, card) => reach(d) + ((tallest - heightOf(clampIndex(card))) * fit * depthScale(d) / 2 * Math.min(1, d)) / step,
      start: drawnAt,
      render,
      /* The rest of the movement at once. */
      fly: (course, start) => {
        const clock = passing ? null : play([], 0, start);
        if (!clock) return null;
        if (!lifted) lift();
        const crew = new Map<Card, Flight>();
        air = { course, start, now: clock.elapsed, crew };
        board();
        coming = window.setTimeout(supply);
        return {
          elapsed: clock.elapsed,
          stop: () => {
            air = null;
            crew.forEach((flight) => flight.stop());
          },
        };
      },
      follow: pos => {
        drawnAt = pos;
        sight = reaches(pos);
        /* A card that is late is not made here: the movement goes on without
           this frame, and the next task makes it (`supply`). Made in the frame
           it reached the screen no sooner, and held it twice as long. */
        board();
        order(pos);
        front(pos, false);
      },
      onTarget: index => {
        goal = index;
        if (Math.abs(index - drawnAt) <= FAR) passing = null;
        active.current = ids[index];
      },
      onSettle: (index, focus) => {
        active.current = ids[index];
        passing = null;
        while (answer());
        if (outgrown()) layOut();
        if (readies) linger();
        prepare();
        if (focus) cards.get(index)?.el.querySelector<HTMLButtonElement>("h2 button")?.focus({ preventScroll: true });
      },
    });
    navigate.current = (id, focus) => {
      const i = indexOf.get(id);
      if (i === undefined) return;
      if (Math.abs(i - drawnAt) > FAR) passing = new Map();
      asked = true;
      engine?.goTo(i, { focus });
      asked = false;
    };

    /* The cards behind are inert: a press on what shows of one lands on the
       list, and brings that card to the front. (A press that caught a moving
       stack never gets here: the engine swallows that click.) */
    const click = (e: MouseEvent) => {
      if (e.target !== node || !e.detail || n < 2) return;
      const ahead = clampIndex(Math.round(drawnAt));
      /* The nearest layer first: the card showing on top at that point. */
      const hit = [...cards.values()].filter(({ i, written }) => i !== ahead && written.on)
        .sort((a, b) => Math.abs(a.i - drawnAt) - Math.abs(b.i - drawnAt))
        .find(({ el }) => {
          const r = el.getBoundingClientRect();
          return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
        });
      if (!hit) return;
      engine?.goTo(hit.i);
      heard.current?.(ids[hit.i]);
    };
    const controller = new AbortController();
    node.addEventListener("click", click, { capture: true, signal: controller.signal });
    window.addEventListener("resize", measure, { signal: controller.signal });
    /* A tablet that is given a mouse, or loses it. */
    touch.addEventListener("change", () => {
      lifted = false;
      cards.forEach((card) => {
        card.written.lift = "";
        card.lift = liftOf(card.el);
      });
      layOut();
    }, { signal: controller.signal });
    if (bar.current) resize.observe(bar.current);
    /* What is said above the cards can take more or less room. */
    for (let el = node.previousElementSibling; el; el = el.previousElementSibling) resize.observe(el);
    measure();
    adopt.current = adoptCards;
    prepare();
    return () => {
      preparing?.();
      window.clearTimeout(coming);
      window.clearTimeout(lingering);
      node.removeAttribute("data-ready");
      controller.abort();
      resize.disconnect();
      engine?.destroy();
      navigate.current = adopt.current = undefined;
    };
  }, [ids, heavy, list, bar, active]);

  useLayoutEffect(() => {
    adopt.current?.();
  }, [there]);

  return { there, align };
}
