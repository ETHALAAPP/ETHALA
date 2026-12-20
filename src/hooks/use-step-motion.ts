import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

export type Meter = { total: number; current: number; fraction: number; path: string };
export const MeterContext = createContext<{ current: Meter | null }>({ current: null });

export function useStepMotion(current = 0, total = 0) {
  const meter = useContext(MeterContext);
  const fill = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const el = fill.current;
    if (!el || !total) return;
    const previous = meter.current;
    const fraction = current / total;
    // Quiz questions can change without adding a history entry.
    if (previous?.path === pathname && previous.current !== current) {
      content.current?.style.setProperty("--screen-direction", current < previous.current ? "-1" : "1");
    }
    const reduced = document.documentElement.classList.contains("reduce-motion") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = previous?.total === total ? previous.fraction : fraction;
    const animation = !reduced && start !== fraction
      ? el.animate([{ transform: `scaleX(${start})` }, { transform: `scaleX(${fraction})` }],
          { duration: 360, easing: "cubic-bezier(.22,.72,.28,1)" })
      : null;
    return () => {
      // Sample the in-flight fill before the next step replaces its track.
      const progress = animation?.effect?.getComputedTiming().progress ?? 1;
      meter.current = { current, total, path: pathname, fraction: start + (fraction - start) * progress };
      animation?.cancel();
    };
  }, [current, total, pathname, meter]);
  return { fill, content };
}
