import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Makes every layout change inside `ref` glide instead of jump (FLIP).
 *
 * After each render it compares where the container's sections and choice
 * chips were with where they now are: anything that moved slides from its old
 * place, anything new fades in. Sections are measured against the container,
 * chips against their own section, so a chip inside a moving section never
 * moves twice. An interrupted glide continues from where it is on screen.
 * Reduced motion: nothing animates.
 */
const SELECTOR = ":scope > *, [role=radio], [role=checkbox]";
const EASE = "cubic-bezier(.2,.8,.2,1)";

export function useLayoutGlide(ref: RefObject<HTMLElement>) {
  const last = useRef<{ root: HTMLElement | null; at: Map<Element, { x: number; y: number }> }>({ root: null, at: new Map() });

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const previous = last.current.root === root ? last.current.at : null;
    const items = Array.from(root.querySelectorAll<HTMLElement>(SELECTOR));

    // Where an interrupted glide currently shows each element, then its layout.
    const inFlight = new Map<Element, { x: number; y: number }>();
    for (const el of items) {
      const running = el.getAnimations().filter((a) => a.id === "glide");
      if (!running.length) continue;
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      inFlight.set(el, { x: m.m41, y: m.m42 });
      running.forEach((a) => a.cancel());
    }
    const rootBox = root.getBoundingClientRect();
    const sectionOf = (el: HTMLElement) => {
      let s = el;
      while (s.parentElement && s.parentElement !== root) s = s.parentElement;
      return s;
    };
    const now = new Map<Element, { x: number; y: number }>();
    for (const el of items) {
      const section = sectionOf(el);
      const anchor = section === el ? rootBox : section.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      now.set(el, { x: box.left - anchor.left, y: box.top - anchor.top });
    }
    last.current = { root, at: now };

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
    if (!previous || reduce) return;
    for (const el of items) {
      const to = now.get(el)!;
      const from = previous.get(el);
      if (!from) {
        el.animate(
          [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
          { duration: 240, delay: 60, easing: EASE, fill: "backwards", id: "glide" },
        );
        continue;
      }
      const off = inFlight.get(el) ?? { x: 0, y: 0 };
      const dx = from.x + off.x - to.x;
      const dy = from.y + off.y - to.y;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
        { duration: 280, easing: EASE, id: "glide" },
      );
    }
  });
}
