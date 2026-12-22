import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";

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
    const start = previous?.total === total ? previous.fraction : fraction;
    const animation = !motionReduced() && start !== fraction
      ? el.animate([{ transform: `scaleX(${start})` }, { transform: `scaleX(${fraction})` }],
          { duration: MOTION.page, easing: EASE_MOVE })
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
