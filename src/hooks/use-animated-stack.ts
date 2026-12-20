import { useLayoutEffect, useRef } from "react";

/**
 * Size a vertical stack from its non-shrinking rows. Measure the rows, never
 * the animated viewport, so a change in target doesn't create a resize loop.
 * CSS retargets from the currently displayed height, even midway through a step.
 */
export function useAnimatedStack() {
  const ref = useRef<HTMLDivElement>(null);
  const positions = useRef(new WeakMap<HTMLElement, { top: number; slide?: Animation }>());
  useLayoutEffect(() => {
    const stack = ref.current;
    if (!stack) return;
    const rows = Array.from(stack.children);
    const measure = () => {
      const height = rows.reduce((sum, row) => sum + row.getBoundingClientRect().height, 0);
      // A validation message or an extra field can move siblings without
      // changing steps. Offset coordinates exclude the step's own slide.
      const moves: { node: HTMLElement; top: number; delta: number }[] = [];
      for (const node of stack.querySelectorAll<HTMLElement>("[data-stack-group] > *")) {
        const top = node.offsetTop;
        const last = positions.current.get(node);
        if (!last) positions.current.set(node, { top });
        else if (last.top !== top) {
          const shift = last.slide?.playState === "running"
            ? new DOMMatrix(getComputedStyle(node).transform).m42 : 0;
          moves.push({ node, top, delta: last.top + shift - top });
        }
      }
      if (height) stack.style.setProperty("--stack-height", height + "px");
      else stack.style.removeProperty("--stack-height");
      if (!moves.length) return;
      const reduced = document.documentElement.classList.contains("reduce-motion") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const { node, top, delta } of moves) {
        positions.current.get(node)?.slide?.cancel();
        const slide = reduced ? undefined : node.animate(
          [{ transform: `translateY(${delta}px)` }, { transform: "none" }],
          { duration: 300, easing: "cubic-bezier(.22,.78,.25,1)" },
        );
        positions.current.set(node, { top, slide });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const row of rows) observer.observe(row, { box: "border-box" });
    return () => observer.disconnect();
  });
  return ref;
}
