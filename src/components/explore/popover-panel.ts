import { createContext, useContext, useEffect, useRef } from "react";

import { MOTION, motionReduced } from "@/lib/motion";

/** True inside the desktop « Filtres » popover (`ExploreSheet`): what unfolds
    in it is brought to the middle of the view (`useCentreOnUnfold`). */
export const PopoverPanel = createContext(false);
export const usePopoverPanel = () => useContext(PopoverPanel);

/** The glide is the fold's own movement: `panel` (300 ms) on the `move`
    curve, cubic-bezier(.22,.8,.24,1) — the same as `--motion-panel` /
    `--ease-move`, so the view and the compartment travel as one. */
const GLIDE_MS = MOTION.panel;
/** What loads late in an unfolded part (the map) keeps being followed, gently,
    until its size settles — never longer than this. */
const SETTLE_MS = 1200;

function easeMove(t: number): number {
  // Solve x(u) = t for the bezier (.22,.8,.24,1), then return y(u).
  const x1 = 0.22, y1 = 0.8, x2 = 0.24, y2 = 1;
  const bx = (u: number) => 3 * x1 * u * (1 - u) ** 2 + 3 * x2 * u * u * (1 - u) + u ** 3;
  let lo = 0, hi = 1, u = t;
  for (let i = 0; i < 20; i++) {
    u = (lo + hi) / 2;
    if (bx(u) < t) lo = u; else hi = u;
  }
  return 3 * y1 * u * (1 - u) ** 2 + 3 * y2 * u * u * (1 - u) + u ** 3;
}

/**
 * Brings what just unfolded — from the top of `span()[0]` to the bottom of
 * `span()[1]` — to the middle of the popover's scrolling view, frame by frame
 * while it unfolds (its target moves as it grows and as what folds above it
 * shrinks), eased, never past either end. Taller than the view, its head
 * stays in sight. A hand on the panel (wheel, press) takes over at once.
 * `key` restarts it for another target within the same component.
 */
export function useCentreOnUnfold(active: boolean, span: () => [HTMLElement | null, HTMLElement | null], key?: unknown) {
  const read = useRef(span);
  read.current = span;
  useEffect(() => {
    if (!active) return;
    const [first] = read.current();
    const box = first?.closest<HTMLElement>("[data-panel-scroll]");
    if (!box) return;
    const target = () => {
      const [head, tail] = read.current();
      if (!head) return box.scrollTop;
      const b = box.getBoundingClientRect();
      const top = head.getBoundingClientRect().top;
      const bottom = (tail ?? head).getBoundingClientRect().bottom;
      const at = box.scrollTop + top - b.top;
      const height = bottom - top;
      const wanted = height > box.clientHeight - 24 ? at - 12 : at + height / 2 - box.clientHeight / 2;
      return Math.max(0, Math.min(box.scrollHeight - box.clientHeight, wanted));
    };
    if (motionReduced()) {
      const late = window.setTimeout(() => { box.scrollTop = target(); }, 50);
      return () => clearTimeout(late);
    }
    const start = box.scrollTop, began = performance.now();
    let frame = 0;
    let still = 0;
    const tick = (now: number) => {
      const elapsed = now - began;
      const goal = target();
      if (elapsed < GLIDE_MS) {
        box.scrollTop = start + (goal - start) * easeMove(elapsed / GLIDE_MS);
      } else {
        // Settling: close the gap a late load opened, at the same pace.
        const gap = goal - box.scrollTop;
        box.scrollTop += Math.abs(gap) < 1 ? gap : gap * 0.2;
        still = Math.abs(gap) < 1 ? still + 1 : 0;
        if (still > 6 || elapsed > GLIDE_MS + SETTLE_MS) return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stop = () => cancelAnimationFrame(frame);
    box.addEventListener("wheel", stop, { once: true, passive: true });
    box.addEventListener("pointerdown", stop, { once: true });
    return () => {
      stop();
      box.removeEventListener("wheel", stop);
      box.removeEventListener("pointerdown", stop);
    };
  }, [active, key]);
}
