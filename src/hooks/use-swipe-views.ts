import { useEffect } from "react";

import { lockAxis, neighbourTab, swipeStep, SWIPE, type Axis } from "@/lib/swipe-views";

/* ---------------------------------------------------------------------------
   Phone only: a horizontal swipe on a screen's content selects the
   neighbouring tab of its views bar (`.workspace-tabs`) — by clicking it, so
   the screen's own `onChange`, its address and its slide are exactly a tap's.

   Touch events, passive: they keep arriving while the page scrolls, and the
   gesture never blocks a vertical scroll. Nothing claims the gesture where
   the content already uses a horizontal drag: a map, a row that scrolls
   sideways, a field, a dialog, a slider, the views bar itself, or anything
   marked `data-swipe-ignore`. A touch starting at the screen's very side is
   left to the system's Back gesture.
   ------------------------------------------------------------------------ */

const PHONE = "(max-width: 767px)";
const IGNORE = [
  "input", "textarea", "select", "[contenteditable=true]", "[role=dialog]", "[role=tablist]",
  "[role=slider]", ".maplibregl-map", "[data-swipe-ignore]",
].join(",");

const visible = (el: Element) => el.getClientRects().length > 0;

function scrollsSideways(from: Element | null, stop: Element): boolean {
  for (let el = from; el && el !== stop; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const overflow = getComputedStyle(el).overflowX;
      if (overflow === "auto" || overflow === "scroll") return true;
    }
  }
  return false;
}

function viewsBar(): HTMLButtonElement[] | null {
  const list = [...document.querySelectorAll(".workspace-tabs [role=tablist]")].find(visible);
  const tabs = list ? [...list.querySelectorAll<HTMLButtonElement>("[role=tab]")] : [];
  return tabs.length > 1 ? tabs : null;
}

export function useSwipeViews() {
  useEffect(() => {
    const phone = matchMedia(PHONE);
    let start: { x: number; y: number; t: number } | null = null;
    let axis: Axis = "pending";

    const begin = (e: TouchEvent) => {
      start = null;
      if (!phone.matches || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const target = e.target instanceof Element ? e.target : null;
      const main = target?.closest("main");
      if (!target || !main || target.closest(IGNORE) || scrollsSideways(target, main)) return;
      if (touch.clientX < SWIPE.edge || touch.clientX > window.innerWidth - SWIPE.edge) return;
      if (!viewsBar()) return;
      start = { x: touch.clientX, y: touch.clientY, t: e.timeStamp };
      axis = "pending";
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      if (e.touches.length !== 1) { start = null; return; }
      if (axis === "pending") {
        axis = lockAxis(e.touches[0].clientX - start.x, e.touches[0].clientY - start.y);
        if (axis === "y") start = null;
      }
    };
    const end = (e: TouchEvent) => {
      const from = start;
      start = null;
      if (!from || axis !== "x") return;
      const touch = e.changedTouches[0];
      const step = swipeStep(touch.clientX - from.x, touch.clientY - from.y, e.timeStamp - from.t, window.innerWidth);
      if (!step) return;
      const tabs = viewsBar();
      if (!tabs) return;
      const current = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
      const next = neighbourTab(tabs.map((tab) => tab.getBoundingClientRect().left), current, step);
      if (next !== null) tabs[next].click();
    };
    const cancel = () => { start = null; };

    const options = { passive: true, capture: true } as const;
    document.addEventListener("touchstart", begin, options);
    document.addEventListener("touchmove", move, options);
    document.addEventListener("touchend", end, options);
    document.addEventListener("touchcancel", cancel, options);
    return () => {
      document.removeEventListener("touchstart", begin, options);
      document.removeEventListener("touchmove", move, options);
      document.removeEventListener("touchend", end, options);
      document.removeEventListener("touchcancel", cancel, options);
    };
  }, []);
}
