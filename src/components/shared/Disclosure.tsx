import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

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
export default function Disclosure({ open, children, className, id, compact }: {
  open: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
  /** Leave no empty grid/flex item between siblings once folded. */
  compact?: boolean;
}) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = outer.current;
    if (!box) return;
    box.inert = !open;
    if (open || !mounted) return;
    // No transitionend fires with reduced motion or a hidden ancestor.
    const fold = box.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === "grid-template-rows");
    if (!fold) return setMounted(false);
    let closing = true;
    const finish = () => { if (closing) setMounted(false); };
    fold.finished.then(finish, finish);
    return () => { closing = false; };
  }, [open, mounted]);
  /* While open, a change of content (a status replacing an error, a retry)
     eases to its new height instead of snapping. */
  useEffect(() => {
    const box = outer.current, content = inner.current;
    if (!open || !box || !content) return;
    let height = content.offsetHeight;
    const observer = new ResizeObserver(() => {
      const next = content.offsetHeight;
      const from = height;
      height = next;
      // The fold itself (a CSS transition) already animates the height.
      if (Math.abs(next - from) < 1 || box.getAnimations().some((a) => a instanceof CSSTransition)) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion")) return;
      box.getAnimations().forEach((a) => a.cancel());
      box.animate([{ height: `${from}px` }, { height: `${next}px` }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)", id: "fold-resize" });
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [open]);
  if (compact && !mounted) return null;
  return (
    <div
      ref={outer}
      id={id}
      className={cn(
        compact && "feedback-reveal",
        "grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
      style={{ transitionTimingFunction: "cubic-bezier(.2,.8,.2,1)" }}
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
