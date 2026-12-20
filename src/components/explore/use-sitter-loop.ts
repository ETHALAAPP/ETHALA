import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";

/** Keep one real, focusable row per sitter. Only rotate the keyed rows at
 * the ends, preserving the outgoing card's position before the next paint. */
export function useSitterLoop(
  ids: Set<string>,
  bar: RefObject<HTMLDivElement>,
  visible: boolean,
  reduced: boolean,
  restoredFirst?: string,
  restoredCard?: string,
) {
  const list = useRef<HTMLUListElement>(null);
  const [rotation, setRotation] = useState({ ids, first: restoredFirst });
  if (rotation.ids !== ids) setRotation({ ids, first: undefined });
  const first = rotation.ids === ids ? rotation.first : undefined;
  const active = useRef(restoredCard);
  const motion = useRef<{ frame: number; target: HTMLElement } | null>(null);
  const stop = useCallback(() => {
    if (motion.current) cancelAnimationFrame(motion.current.frame);
    motion.current = null;
  }, []);
  const align = useCallback((target: HTMLElement) => {
    const node = list.current;
    if (!node) return;
    stop();
    active.current = target.dataset.rowId;
    node.dataset.sliding = "";
    const start = node.scrollTop;
    const distance = target.getBoundingClientRect().top - node.getBoundingClientRect().top - 16;
    const scroll = (progress: number) => {
      node.scrollTop = start + distance * progress;
      if (progress === 1) delete node.dataset.sliding;
    };
    if (reduced || matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(distance) < 1) {
      scroll(1);
      return;
    }
    const began = performance.now();
    const tick = (time: number) => {
      const progress = Math.max(0, Math.min(1, (time - began) / 360));
      scroll(1 - (1 - progress) ** 3);
      motion.current = progress < 1 ? { frame: requestAnimationFrame(tick), target } : null;
    };
    motion.current = { frame: requestAnimationFrame(tick), target };
  }, [reduced, stop]);

  useLayoutEffect(() => {
    const node = list.current;
    if (!visible || !node) return;
    const measure = () => {
      const available = innerHeight - node.getBoundingClientRect().top - window.scrollY - 12;
      const tallest = Math.max(...Array.from(node.children, el => el.getBoundingClientRect().height));
      node.style.height = Math.ceil(Math.max(tallest + 32, available)) + "px";
    };
    measure();
    const resize = new ResizeObserver(measure);
    if (bar.current) resize.observe(bar.current);
    for (const row of node.children) resize.observe(row);
    for (const row of node.children) {
      if (row instanceof HTMLElement && row.dataset.rowId === active.current) {
        node.scrollTop = row.offsetTop - 16;
        break;
      }
    }
    const step = (direction: number) => {
      const rows = Array.from(node.children) as HTMLElement[];
      const top = node.getBoundingClientRect().top + 16;
      const distance = (el: HTMLElement) => Math.abs(el.getBoundingClientRect().top - top);
      const current = motion.current?.target ?? rows.reduce((a, b) => distance(a) <= distance(b) ? a : b);
      const index = rows.indexOf(current);
      const count = rows.length;
      const target = rows[(index + direction + count) % count];
      // Replenish the space below the viewport before the final row reaches
      // the top. In reverse, prepend the preceding rows at the first edge.
      if ((direction > 0 && index >= count - 3 && index > 0) || (direction < 0 && index === 0)) {
        const head = direction < 0 ? rows[Math.max(1, count - 3)] : count > 3 ? rows[index - 1] : current;
        const y = current.getBoundingClientRect().top;
        node.dataset.sliding = "";
        flushSync(() => setRotation({ ids, first: head.dataset.rowId }));
        node.scrollTop += current.getBoundingClientRect().top - y;
      }
      align(target);
    };

    // A trackpad delivers many events, including a long decaying tail. A
    // reversal or a fresh impulse can take over before the slide finishes.
    let lastTime = -Infinity, lastDelta = 0, accumulated = 0, consumed = false;
    const wheel = (event: WheelEvent) => {
      if (ids.size < 2 || event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      const gap = event.timeStamp - lastTime;
      const magnitude = Math.abs(delta);
      if (gap > 160 || delta * lastDelta < 0 ||
          (gap > 65 && magnitude >= 40 && magnitude >= Math.abs(lastDelta)) ||
          (gap > 35 && magnitude > 18 && magnitude > Math.abs(lastDelta) * 3)) {
        accumulated = 0;
        consumed = false;
      }
      lastTime = event.timeStamp;
      lastDelta = delta;
      accumulated += delta;
      if (!consumed && Math.abs(accumulated) >= 8) {
        consumed = true;
        step(Math.sign(delta));
      }
    };
    let start: Touch | null = null;
    const begin = (e: TouchEvent) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    };
    const cancel = () => { start = null; };
    const end = (e: TouchEvent) => {
      if (!start || ids.size < 2) return;
      const touch = e.changedTouches[0];
      const dy = start.clientY - touch.clientY;
      const dx = start.clientX - touch.clientX;
      cancel();
      if (Math.abs(dy) < 32 || Math.abs(dy) <= Math.abs(dx)) return;
      e.preventDefault();
      step(Math.sign(dy));
    };
    const focus = (event: FocusEvent) => {
      const row = (event.target as HTMLElement).closest<HTMLElement>("[data-row-id]");
      if (row && row !== motion.current?.target && (event.target as HTMLElement).matches(":focus-visible")) align(row);
    };
    const key = (event: KeyboardEvent) => {
      if (ids.size < 2 || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) step(event.key === "ArrowDown" ? 1 : -1);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    node.addEventListener("touchstart", begin, { passive: true });
    node.addEventListener("touchcancel", cancel);
    node.addEventListener("touchend", end, { passive: false });
    window.addEventListener("resize", measure);
    node.addEventListener("focusin", focus);
    node.addEventListener("keydown", key);
    return () => {
      stop();
      delete node.dataset.sliding;
      resize.disconnect();
      node.removeEventListener("wheel", wheel);
      node.removeEventListener("touchstart", begin);
      node.removeEventListener("touchcancel", cancel);
      node.removeEventListener("touchend", end);
      window.removeEventListener("resize", measure);
      node.removeEventListener("focusin", focus);
      node.removeEventListener("keydown", key);
    };
  }, [align, bar, ids, stop, visible]);

  return { list, first, align, active };
}
