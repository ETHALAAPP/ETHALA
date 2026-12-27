import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** React 18 does not know `inert` as a property: it is written as is. */
const INERT = { inert: "" } as Record<string, string>;

/**
 * Content that unfolds downward under the control that opens it, and folds
 * back up when closed — in place, never as another page.
 *
 * The height animates through a one-row grid (0fr ↔ 1fr), so it follows the
 * content's real height without measuring it. Children mount on the first
 * opening and stay mounted until the fold has finished, so closing shows the
 * content leaving rather than an empty box shrinking. Closed, the content is
 * inert: nothing in it can be focused or read. Reduced motion: it simply
 * appears and disappears.
 */
export default function Disclosure({ open, children, className, id, compact, measured = false }: {
  open: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
  /** Leave no empty grid/flex item between siblings once folded. */
  compact?: boolean;
  /** Retarget the fold when asynchronous content changes size mid-transition. */
  measured?: boolean;
}) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = outer.current, content = inner.current;
    if (!measured || !open || !box || !content) return;
    // Measure the natural content, never the animated viewport. CSS starts
    // each new transition at the current height, including during reversals.
    const measure = () => box.style.setProperty("--fold-height", content.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content, { box: "border-box" });
    return () => observer.disconnect();
  }, [measured, open]);
  useLayoutEffect(() => {
    const box = outer.current;
    if (!box || open || !mounted) return;
    // No transitionend fires with reduced motion or a hidden ancestor.
    const fold = box.getAnimations().find(a => a instanceof CSSTransition &&
      a.transitionProperty === (measured ? "height" : "grid-template-rows"));
    if (!fold) return setMounted(false);
    let closing = true;
    const finish = () => { if (closing) setMounted(false); };
    fold.finished.then(finish, finish);
    return () => { closing = false; };
  }, [open, mounted, measured]);
  /* While open, a change of content (a status replacing an error, a retry)
     eases to its new height instead of snapping. */
  useEffect(() => {
    const box = outer.current, content = inner.current;
    if (measured || !open || !box || !content) return;
    let height = content.offsetHeight;
    const observer = new ResizeObserver(() => {
      const next = content.offsetHeight;
      const from = height;
      height = next;
      // The fold itself (a CSS transition) already animates the height.
      if (Math.abs(next - from) < 1 || box.getAnimations().some((a) => a instanceof CSSTransition)) return;
      if (motionReduced()) return;
      box.getAnimations().forEach((a) => a.cancel());
      box.animate([{ height: `${from}px` }, { height: `${next}px` }], { duration: MOTION.panel, easing: EASE_MOVE, id: "fold-resize" });
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [open, measured]);
  if (compact && !mounted) return null;
  return (
    <div
      ref={outer}
      id={id}
      /* Born inert when folded: set after the fact, each fold of a form had
         the browser style the whole form once more as it opened. */
      {...(open ? undefined : INERT)}
      className={cn(
        compact && "feedback-reveal",
        "duration-300 motion-reduce:transition-none",
        measured ? "overflow-hidden transition-[height,opacity]" : "grid transition-[grid-template-rows,opacity]",
        !measured && (open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"),
        open ? "opacity-100" : "opacity-0",
      )}
      style={{
        height: measured ? (open ? "var(--fold-height, 0px)" : 0) : undefined,
        transitionTimingFunction: "var(--ease-move)",
      }}
    >
      <div className="min-h-0 overflow-hidden">
        <div ref={inner} className={className}>{mounted && children}</div>
      </div>
    </div>
  );
}

/** Keep the last message visible through its exit, inert and out of the
    accessibility tree as soon as its condition clears. */
export function FeedbackReveal({ children }: { children: ReactNode }) {
  const last = useRef<ReactNode>(null);
  useLayoutEffect(() => {
    if (children) last.current = children;
  }, [children]);
  return <Disclosure compact open={!!children}>{children || last.current}</Disclosure>;
}
