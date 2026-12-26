import { useEffect, type RefObject } from "react";

import { motionReduced } from "@/lib/motion";
import { performanceTier } from "@/lib/performance";

/* ---------------------------------------------------------------------------
   MAGNETIC BUTTON (rule 07) — the one main action of a screen leans towards
   the cursor as it comes near, and settles back when it leaves.

   Reserved to a mouse or a trackpad: there is no « near » for a finger, and a
   keyboard has its focus ring. It never moves by more than REACH.pull pixels,
   and always towards the cursor, so a click aimed at the button lands on it.
   It is written on `translate`, which leaves `transform` to the press.
   ------------------------------------------------------------------------ */

const REACH = { near: 36, pull: 6, follow: 0.2, ease: 0.18 } as const;

type Magnet = { el: HTMLElement; x: number; y: number };
const magnets = new Set<Magnet>();
let pointer: { x: number; y: number } | null = null;
let frame = 0;

/** Where an element should lean, from the pointer and its box at rest. */
export function pull(pointer: { x: number; y: number } | null, box: { left: number; top: number; width: number; height: number }) {
  if (!pointer) return { x: 0, y: 0 };
  const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
  const dx = pointer.x - cx, dy = pointer.y - cy;
  const outside = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2));
  if (outside >= REACH.near) return { x: 0, y: 0 };
  const force = (1 - outside / REACH.near) * REACH.follow;
  const clamp = (v: number) => Math.max(-REACH.pull, Math.min(REACH.pull, v));
  return { x: clamp(dx * force), y: clamp(dy * force) };
}

function step() {
  frame = 0;
  let moving = false;
  /* Read every box first, then write: one layout per frame, never more. */
  const goals = [...magnets].map((m) => {
    const box = m.el.getBoundingClientRect();
    return pull(pointer, { left: box.left - m.x, top: box.top - m.y, width: box.width, height: box.height });
  });
  [...magnets].forEach((m, i) => {
    const dx = goals[i].x - m.x, dy = goals[i].y - m.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.05) {
      m.x = goals[i].x; m.y = goals[i].y;
    } else {
      m.x += dx * REACH.ease; m.y += dy * REACH.ease;
      moving = true;
    }
    m.el.style.translate = m.x || m.y ? `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px` : "";
  });
  if (moving) frame = requestAnimationFrame(step);
}
const wake = () => { if (!frame && magnets.size) frame = requestAnimationFrame(step); };
const move = (e: PointerEvent) => { pointer = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY }; wake(); };
const leave = () => { pointer = null; wake(); };

export function useMagnetic(ref: RefObject<HTMLElement>, on = true) {
  useEffect(() => {
    const el = ref.current;
    if (!on || !el || motionReduced() || performanceTier() === "low" || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const magnet: Magnet = { el, x: 0, y: 0 };
    if (!magnets.size) {
      window.addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
    }
    magnets.add(magnet);
    return () => {
      magnets.delete(magnet);
      el.style.translate = "";
      if (magnets.size) return;
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
    };
  }, [ref, on]);
}
