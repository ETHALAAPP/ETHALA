import { useEffect, useState } from "react";

/** Observe the list's stable boxes, leaving scrolling and hit testing native.
 * Only an item previously outside the viewport earns an entrance. */
export function useScrollReveal() {
  const [node, setNode] = useState<HTMLUListElement | null>(null);
  useEffect(() => {
    const device = navigator as Navigator & { deviceMemory?: number };
    if (!node || !window.IntersectionObserver || !Element.prototype.animate || navigator.hardwareConcurrency <= 2 ||
        (device.deviceMemory ?? 8) <= 2) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const outside = new WeakMap<Element, number>();
    const last = new WeakMap<Element, number>();
    const playing = new Map<Element, Animation>();
    const cancel = () => {
      playing.forEach(animation => animation.cancel());
      playing.clear();
    };
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        const el = entry.target;
        if (!entry.isIntersecting) {
          outside.set(el, entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0) ? -1 : 1);
          playing.get(el)?.cancel();
          continue;
        }
        const direction = outside.get(el);
        outside.delete(el);
        const root = document.documentElement;
        if (!direction || reduced.matches || root.classList.contains("reduce-motion") ||
            root.hasAttribute("data-profile-motion") || el.matches(":focus-within") ||
            entry.time - (last.get(el) ?? -Infinity) < 1600) continue;
        last.set(el, entry.time);
        const animation = el.animate([
          { opacity: 0, transform: `translateY(${direction * 14}px) scale(.992)` },
          { opacity: 1, transform: "none" },
        ], { duration: 240, delay: Math.min(order++, 3) * 32, fill: "backwards", easing: "cubic-bezier(.22,.78,.25,1)" });
        playing.set(el, animation);
        animation.onfinish = animation.oncancel = () => {
          if (playing.get(el) === animation) playing.delete(el);
        };
      }
    });
    const observe = () => {
      observer.disconnect();
      for (const item of node.children) observer.observe(item);
    };
    observe();
    const rows = new MutationObserver(observe);
    rows.observe(node, { childList: true });
    const preferences = new MutationObserver(cancel);
    preferences.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-profile-motion"] });
    reduced.addEventListener("change", cancel);
    return () => {
      observer.disconnect();
      rows.disconnect();
      preferences.disconnect();
      reduced.removeEventListener("change", cancel);
      cancel();
    };
  }, [node]);
  return setNode;
}
