import { useLayoutEffect, useRef } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { textChange } from "@/lib/text-change";
import { cn } from "@/lib/utils";

/**
 * A label that changes without being swapped under the eye: only the words
 * that differ move, the old ones leaving the way the new ones are going, and
 * the rest of the line stays still.
 *
 * `towards` is the direction of the change: 1 forward (the next month), -1
 * back, 0 in place (a count that is recomputed: it rises). A change during a
 * change starts from the newest words. Assistive technology reads one text.
 */
export function FluidText({ text, towards = 0, className }: { text: string; towards?: -1 | 0 | 1; className?: string }) {
  const shown = useRef(text);
  const box = useRef<HTMLSpanElement>(null);
  const change = textChange(shown.current, text);
  const before = useRef(change);
  if (shown.current !== text) before.current = change;
  const { start, old, now, end } = before.current;

  useLayoutEffect(() => {
    if (shown.current === text) return;
    shown.current = text;
    const cell = box.current;
    if (!cell) return;
    cell.querySelectorAll("[data-leaving]").forEach((ghost) => ghost.remove());
    const words = cell.firstElementChild;
    if (!words || motionReduced()) return;
    const sign = document.documentElement.dir === "rtl" ? -1 : 1;
    const at = (way: number) => (towards ? `translateX(${way * towards * sign * 0.6}em)` : `translateY(${way * 0.5}em)`);
    if (old.trim()) {
      const ghost = document.createElement("span");
      ghost.textContent = old;
      ghost.dataset.leaving = "";
      ghost.setAttribute("aria-hidden", "true");
      cell.append(ghost);
      ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: at(-1), filter: "blur(2px)" }], { duration: MOTION.press, easing: "ease-out", fill: "forwards" })
        .finished.then(() => ghost.remove(), () => {});
    }
    words.animate([{ opacity: 0, transform: at(1), filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: MOTION.panel, easing: EASE_MOVE });
  }, [text, towards, old]);

  return (
    <span className={cn("fluid-text", className)}>
      {start}
      <span ref={box} className="fluid-words"><span>{now}</span></span>
      {end}
    </span>
  );
}
