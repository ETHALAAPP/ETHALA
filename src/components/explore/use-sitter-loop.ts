import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

import { MOTION, motionReduced, settle } from "@/lib/motion";

// Enrichr Infinite Snap Cards · https://enrichr.dev/elements/infinite-snap-cards.json
// The five presentation slots wrap over the full result set, never a sliced search.
// The front card is drawn at its real size — its words at the size they are
// set, its buttons at their full target — and gives way only on a short
// screen, never below `least`.
const options = { count: 5, spread: 0.4, least: 0.86, fade: 0.5, sensitivity: 1 };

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
  /** `onSettle`: the person moved another card to the front (wheel, drag,
      arrows). `onPick`: they pressed a card showing behind the front one. */
  events: { onSettle?: (id: string) => void; onPick?: (id: string) => void } = {},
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
    let pos = target, frame = 0, step = 1, shown = -1, fit = 1;
    let painted = new Set(cards.keys());
    const status = node.nextElementSibling;
    const render = () => {
      const center = Math.round(pos);
      const index = wrap(center);
      const next = new Set<number>();
      const count = Math.min(n, options.count);
      const from = Math.round(pos - (count - 1) / 2);
      for (let slot = from; slot < from + count; slot++) {
        const i = wrap(slot);
        const el = cards[i];
        const d = slot - pos, distance = Math.abs(d);
        next.add(i);
        el.style.transform = `translate3d(0, calc(-50% + ${d * step}px), 0) scale(${fit * Math.max(.5, 1 - distance * .13)})`;
        el.style.opacity = String(Math.max(0, 1 - distance * options.fade));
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
      const h = Math.max(...cards.map(el => el.offsetHeight));
      const space = roomBelow(node);
      fit = Math.min(1, Math.max(options.least, (space - (n > 1 ? 40 : 8)) / h));
      step = Math.max(24, h * fit * options.spread);
      const height = Math.ceil(Math.max(h * fit + (n > 1 ? 40 : 8), space));
      node.style.height = height + "px";
      /* The front card starts the column, below just what shows of the card
         before it: nothing for one or two, a third of a card in a longer
         loop — less when the window is short. */
      const above = n > 2 ? h * fit * (options.spread - .065) : 4;
      node.style.setProperty("--loop-center", `${Math.round(h * fit / 2 + Math.min(4 + above, Math.max(4, (height - h * fit) * .36)))}px`);
      render();
    };
    const go = (destination: number, { focus = false, tell }: { focus?: boolean; tell?: "onSettle" | "onPick" } = {}) => {
      cancelAnimationFrame(frame);
      target = destination;
      active.current = cards[wrap(target)].dataset.rowId;
      const start = pos, began = performance.now();
      const finish = () => {
        pos = target = wrap(target);
        frame = 0;
        delete node.dataset.moving;
        render();
        if (focus) cards[target].querySelector<HTMLButtonElement>("h2 button")?.focus({ preventScroll: true });
        /* Once it has landed: a quick run through the cards says one thing. */
        if (tell === "onSettle") heard.current.onSettle?.(active.current!);
      };
      if (tell === "onPick") heard.current.onPick?.(active.current!);
      if (motionReduced() || Math.abs(start - target) < .001) return finish();
      node.dataset.moving = "";
      const tick = (now: number) => {
        const t = Math.max(0, (now - began) / MOTION.cards);
        if (t >= 1) return finish();
        pos = start + (target - start) * settle(t);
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
    let drag: { id: number; x: number; y: number; origin: number; moved: boolean } | null = null;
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
      if (fresh) go(target + Math.sign(dy), { tell: "onSettle" });
    };
    const down = (e: PointerEvent) => {
      if (n < 2 || e.button !== 0 || !e.isPrimary) return;
      suppressClick = false;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, origin: pos, moved: false };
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
      }
      if (motionReduced()) return;
      pos = drag.origin + Math.max(-1, Math.min(1, dy * options.sensitivity / step));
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
      go(target + (e.type === "pointerup" && Math.abs(dy) >= 28 ? Math.sign(dy) : 0), { tell: "onSettle" });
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
      const front = cards[wrap(target)].getBoundingClientRect();
      const side = e.clientY < front.top ? -1 : e.clientY > front.bottom ? 1 : 0;
      if (side && e.clientX > front.left && e.clientX < front.right) go(target + side, { tell: "onPick" });
    };
    const key = (e: KeyboardEvent) => {
      if (n < 2 || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      if (!e.repeat && !drag?.moved) go(target + (e.key === "ArrowDown" ? 1 : -1), { tell: "onSettle" });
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
