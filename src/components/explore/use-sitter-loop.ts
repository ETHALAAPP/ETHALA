import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

// Enrichr Infinite Snap Cards · https://enrichr.dev/elements/infinite-snap-cards.json
// The five presentation slots wrap over the full result set, never a sliced search.
const options = { count: 5, spread: 0.4, scale: 0.8, fade: 0.5, sensitivity: 1 };

export function useSitterLoop(
  ids: Set<string>,
  bar: RefObject<HTMLDivElement>,
  visible: boolean,
  reduced: boolean,
  restoredCard?: string,
) {
  const list = useRef<HTMLUListElement>(null);
  const active = useRef(restoredCard);
  const navigate = useRef<(row: HTMLElement, focus: boolean) => void>();
  const align = useCallback((row: HTMLElement, focus = false) => navigate.current?.(row, focus), []);

  useLayoutEffect(() => {
    const node = list.current;
    if (!visible || !node || !ids.size) return;
    const cards = Array.from(node.children) as HTMLElement[];
    const n = cards.length;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => reduced || media.matches;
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
      const space = innerHeight - node.getBoundingClientRect().top - scrollY - 12;
      fit = options.scale * Math.min(1, Math.max(.88, (space - 16) / h));
      step = Math.max(24, h * fit * options.spread);
      node.style.height = Math.ceil(Math.max(h * fit + 16, space)) + "px";
      render();
    };
    const go = (destination: number, focus = false) => {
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
      };
      if (still() || Math.abs(start - target) < .001) return finish();
      node.dataset.moving = "";
      const tick = (now: number) => {
        const t = Math.max(0, (now - began) / 335);
        if (t >= 1) return finish();
        pos = target + (start - target) * (1 - t) ** 3;
        render();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    navigate.current = (row, focus) => {
      const i = cards.indexOf(row);
      if (i >= 0) go(i + n * Math.round((pos - i) / n), focus);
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
      if (fresh) go(target + Math.sign(dy));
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
      if (still()) return;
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
      go(target + (e.type === "pointerup" && Math.abs(dy) >= 28 ? Math.sign(dy) : 0));
    };
    const click = (e: MouseEvent) => {
      if (suppressClick && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }
    };
    const key = (e: KeyboardEvent) => {
      if (n < 2 || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      if (!e.repeat && !drag?.moved) go(target + (e.key === "ArrowDown" ? 1 : -1));
    };
    const preference = () => go(target);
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
    media.addEventListener("change", preference, { signal });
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
  }, [bar, ids, reduced, visible]);

  return { list, align, active };
}
