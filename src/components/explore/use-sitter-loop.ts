import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

import { CARD_SPRING, motionReduced } from "@/lib/motion";

// Enrichr Infinite Snap Cards · https://enrichr.dev/elements/infinite-snap-cards.json
// The five presentation slots wrap over the full result set, never a sliced search:
// two cards behind the front one above it, two below it. The front card is
// drawn at its real size — its words at the size they are set, its buttons at
// their full target — and gives way only on a short screen, never below `least`.
const options = { count: 5, spread: 0.3, least: 0.86, sensitivity: 1 };

/* Depth, as a function of the distance to the front card (0 = in front).
   One continuous curve for every property, so position, scale, opacity and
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
/** Only the last half-layer fades the card itself, so it is gone at the edge
    of the stack where a card enters or leaves — never popped in or out. */
const edgeOpacity = (x: number) => Math.max(0, Math.min(1, (LAYERS + 0.5 - x) * 2));
/** How far the deepest layer shows beyond the front card, in card heights. */
const peekOf = (layers: number) => options.spread * reach(layers) + depthScale(layers) / 2 - 0.5;

/** What the window leaves for a stage starting at `node`: down to the phone's
    navigation, or to the bottom edge. */
export function roomBelow(node: HTMLElement): number {
  const main = node.closest("main");
  const nav = main ? parseFloat(getComputedStyle(main).paddingBottom) : 0;
  return innerHeight - node.getBoundingClientRect().top - scrollY - Math.max(12, nav);
}

export function useSitterLoop(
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
    const wrap = (i: number) => ((i % n) + n) % n;
    let target = Math.max(0, cards.findIndex(el => el.dataset.rowId === active.current));
    let pos = target, velocity = 0, frame = 0, step = 1, shown = -1, fit = 1;
    let heights = cards.map(() => 0), tallest = 0;
    let painted = new Set(cards.keys());
    /* The slot each painted card stands in, so a press on any card showing
       behind brings that very card forward. */
    const slotOf = new Map<number, number>();
    const status = node.nextElementSibling;
    const render = () => {
      const center = Math.round(pos);
      const index = wrap(center);
      const next = new Set<number>();
      slotOf.clear();
      const count = Math.min(n, options.count);
      const from = Math.round(pos - (count - 1) / 2);
      for (let slot = from; slot < from + count; slot++) {
        const i = wrap(slot);
        const el = cards[i];
        const d = slot - pos, distance = Math.abs(d);
        next.add(i);
        slotOf.set(i, slot);
        /* Placed by its outer edge, not its centre: a shorter card behind is
           moved out by what it lacks, so every layer shows the same band
           whatever the length of its text. */
        const short = (tallest - heights[i]) * fit * depthScale(distance) / 2 * Math.min(1, distance);
        el.style.transform = `translate3d(0, calc(-50% + ${Math.sign(d) * (reach(distance) * step + short)}px), 0) scale(${fit * depthScale(distance)})`;
        el.style.opacity = String(edgeOpacity(distance));
        el.style.setProperty("--depth-veil", String(depthVeil(distance)));
        el.style.zIndex = String(100 - Math.round(distance * 10));
        el.style.visibility = "visible";
      }
      for (const i of painted) if (!next.has(i)) cards[i].style.visibility = "hidden";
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
      const above = layers ? card * (spread * reach(layers) + depthScale(layers) / 2 - .5) : 0;
      node.style.setProperty("--loop-center", `${Math.round(card / 2 + Math.min(4 + above, Math.max(4, (height - card) / 2)))}px`);
      render();
    };
    /* A spring rather than a fixed-length tween: a new input retargets it
       from where the stack is and as fast as it is moving, so several wheel
       notches or a flung drag glide on instead of restarting. Damped just
       short of critical — it lands, it does not bounce. */
    const settleAt = (focus: boolean) => {
      pos = target = wrap(target);
      velocity = 0;
      frame = 0;
      delete node.dataset.moving;
      render();
      if (focus) cards[target].querySelector<HTMLButtonElement>("h2 button")?.focus({ preventScroll: true });
    };
    const go = (destination: number, { focus = false, tell, fling = 0 }: { focus?: boolean; tell?: "onPick"; fling?: number } = {}) => {
      cancelAnimationFrame(frame);
      target = destination;
      active.current = cards[wrap(target)].dataset.rowId;
      if (tell === "onPick") heard.current.onPick?.(active.current!);
      if (fling) velocity = fling;
      if (motionReduced() || (Math.abs(pos - target) < .001 && Math.abs(velocity) < .01)) return settleAt(focus);
      node.dataset.moving = "";
      const { stiffness, damping } = CARD_SPRING;
      let then = performance.now();
      const tick = (now: number) => {
        /* Fixed sub-steps: the same motion at 60 Hz, 120 Hz or after a dropped frame. */
        let left = Math.min(64, now - then) / 1000;
        then = now;
        while (left > 0) {
          const dt = Math.min(left, 1 / 240);
          velocity += (stiffness * (target - pos) - damping * velocity) * dt;
          pos += velocity * dt;
          left -= dt;
        }
        if (Math.abs(target - pos) < .001 && Math.abs(velocity) < .01) return settleAt(focus);
        render();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    navigate.current = (row, focus) => {
      const i = cards.indexOf(row);
      if (i >= 0) go(i + n * Math.round((pos - i) / n), { focus });
    };

    // No idle timer or animation lock. Ignore the momentum tail of one input.
    let last = -Infinity, previous = 0;
    let drag: { id: number; x: number; y: number; origin: number; moved: boolean; at: number; pace: number } | null = null;
    let suppressClick = false;
    const wheel = (e: WheelEvent) => {
      if (n < 2 || e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (drag?.moved) return;
      drag = null;
      const dy = e.deltaY * options.sensitivity * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1);
      const gap = e.timeStamp - last;
      const fresh = gap > 155 || dy * previous < 0 ||
        (gap > 55 && Math.abs(dy) >= Math.max(40, Math.abs(previous))) ||
        (gap > 30 && Math.abs(dy) > Math.max(18, Math.abs(previous) * 3));
      previous = dy;
      last = e.timeStamp;
      if (fresh) go(target + Math.sign(dy));
    };
    const down = (e: PointerEvent) => {
      if (n < 2 || e.button !== 0 || !e.isPrimary) return;
      suppressClick = false;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, origin: pos, moved: false, at: e.timeStamp, pace: 0 };
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (e.pointerType === "mouse" && !e.buttons && !drag.moved) {
        drag = null;
        return;
      }
      const dy = drag.y - e.clientY;
      if (!drag.moved) {
        if (Math.abs(dy) < 6 || Math.abs(dy) <= Math.abs(e.clientX - drag.x)) return;
        drag.moved = true;
        drag.origin = pos;
        node.setPointerCapture(e.pointerId);
        node.dataset.dragging = "";
        cancelAnimationFrame(frame);
        frame = 0;
        velocity = 0;
        delete node.dataset.moving;
      }
      if (motionReduced()) return;
      const next = drag.origin + Math.max(-1, Math.min(1, dy * options.sensitivity / step));
      /* The finger's own speed, smoothed, handed to the spring on release. */
      const elapsed = (e.timeStamp - drag.at) / 1000;
      if (elapsed > 0) drag.pace = drag.pace * .4 + ((next - pos) / elapsed) * .6;
      drag.at = e.timeStamp;
      pos = next;
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(); });
    };
    const up = (e: PointerEvent) => {
      // Touch implicitly captures the original child before the list takes over.
      if (e.type === "lostpointercapture" && e.target !== node) return;
      if (!drag || e.pointerId !== drag.id) return;
      const gesture = drag;
      drag = null;
      if (!gesture.moved) return;
      suppressClick = true;
      delete node.dataset.dragging;
      const dy = gesture.y - e.clientY;
      const fling = e.type === "pointerup" && e.timeStamp - gesture.at < 80 ? Math.max(-12, Math.min(12, gesture.pace)) : 0;
      go(target + (e.type === "pointerup" && Math.abs(dy) >= 28 ? Math.sign(dy) : 0), { fling });
    };
    const click = (e: MouseEvent) => {
      if (suppressClick && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
        return;
      }
      /* The cards behind are inert: a press on what shows of one lands on
         the list, and brings that card to the front. */
      if (e.target !== node || !e.detail || n < 2) return;
      const front = wrap(Math.round(pos));
      /* The nearest layer first: the card showing on top at that point. */
      const behind = [...slotOf.keys()].filter(i => i !== front)
        .sort((a, b) => Math.abs(slotOf.get(a)! - pos) - Math.abs(slotOf.get(b)! - pos));
      const hit = behind.find(i => {
        const r = cards[i].getBoundingClientRect();
        return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      });
      if (hit !== undefined) go(slotOf.get(hit)!, { tell: "onPick" });
    };
    const key = (e: KeyboardEvent) => {
      if (n < 2 || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      if (!e.repeat && !drag?.moved) go(target + (e.key === "ArrowDown" ? 1 : -1));
    };
    const controller = new AbortController();
    const { signal } = controller;
    node.addEventListener("wheel", wheel, { passive: false, signal });
    node.addEventListener("pointerdown", down, { signal });
    node.addEventListener("pointermove", move, { signal });
    node.addEventListener("pointerup", up, { signal });
    node.addEventListener("pointercancel", up, { signal });
    node.addEventListener("lostpointercapture", up, { signal });
    node.addEventListener("click", click, { capture: true, signal });
    node.addEventListener("dragstart", e => e.preventDefault(), { signal });
    node.addEventListener("keydown", key, { signal });
    window.addEventListener("resize", measure, { signal });
    const resize = new ResizeObserver(measure);
    if (bar.current) resize.observe(bar.current);
    cards.forEach(el => resize.observe(el));
    measure();
    return () => {
      controller.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      navigate.current = undefined;
      delete node.dataset.moving;
      delete node.dataset.dragging;
    };
  }, [bar, ids, visible]);

  return { list, align, active };
}
