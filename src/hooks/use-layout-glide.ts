import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";

/**
 * Makes every layout change inside `ref` glide instead of jump (FLIP).
 *
 * After each render it compares where the container's sections and choice
 * chips were with where they now are: anything that moved slides from its old
 * place, anything new fades in. Sections are measured against the container,
 * chips against their own section, so a chip inside a moving section never
 * moves twice. An interrupted glide continues from where it is on screen.
 *
 * What a fold pushes (`Disclosure`) already moves with it: nothing glides over
 * a fold, and the places it leaves are read again as it goes (the observer),
 * so the next render never starts from where things were before it.
 * Reduced motion: nothing animates.
 */
const SELECTOR = ":scope > *, [role=radio], [role=checkbox]";

type Spot = { x: number; y: number };
const glidesOf = (el: Element) => el.getAnimations().filter((a) => a.id === "glide");
const drift = (el: Element): Spot => {
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
  return { x: m.m41, y: m.m42 };
};
const folding = (root: Element) =>
  root.getAnimations({ subtree: true }).some((a) => a instanceof CSSTransition && ["height", "grid-template-rows"].includes(a.transitionProperty));

/** Where everything stands in the layout, wherever a glide draws it. */
function places(root: HTMLElement): Map<Element, Spot> {
  const rootBox = root.getBoundingClientRect();
  const at = new Map<Element, Spot>();
  for (const el of root.querySelectorAll<HTMLElement>(SELECTOR)) {
    let section = el;
    while (section.parentElement && section.parentElement !== root) section = section.parentElement;
    const anchor = section === el ? rootBox : section.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const off = glidesOf(el).length ? drift(el) : { x: 0, y: 0 };
    at.set(el, { x: box.left - anchor.left - off.x, y: box.top - anchor.top - off.y });
  }
  return at;
}

export function useLayoutGlide(ref: RefObject<HTMLElement>) {
  const last = useRef<{ root: HTMLElement | null; at: Map<Element, Spot> }>({ root: null, at: new Map() });
  const watch = useRef<{ observer: ResizeObserver; seen: WeakSet<Element> } | null>(null);
  useEffect(() => () => watch.current?.observer.disconnect(), []);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    watch.current ??= {
      observer: new ResizeObserver(() => {
        if (last.current.root?.isConnected) last.current.at = places(last.current.root);
      }),
      seen: new WeakSet(),
    };
    const { observer, seen } = watch.current;
    for (const el of [root, ...root.children]) {
      if (seen.has(el)) continue;
      seen.add(el);
      observer.observe(el);
    }

    const previous = last.current.root === root ? last.current.at : null;
    const now = places(root);
    last.current = { root, at: now };
    if (!previous || motionReduced() || folding(root)) return;
    for (const [el, to] of now) {
      const from = previous.get(el);
      if (!from) {
        el.animate(
          [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
          { duration: MOTION.reveal, delay: 60, easing: EASE_MOVE, fill: "backwards", id: "glide" },
        );
        continue;
      }
      if (Math.abs(from.x - to.x) < 0.5 && Math.abs(from.y - to.y) < 0.5) continue;
      const running = glidesOf(el);
      const off = running.length ? drift(el) : { x: 0, y: 0 };
      running.forEach((a) => a.cancel());
      el.animate(
        [{ transform: `translate(${from.x + off.x - to.x}px, ${from.y + off.y - to.y}px)` }, { transform: "none" }],
        { duration: MOTION.panel, easing: EASE_MOVE, id: "glide" },
      );
    }
  });
}
