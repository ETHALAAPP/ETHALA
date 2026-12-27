import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

import { MeterContext, type Meter } from "@/hooks/use-step-motion";
import { tell } from "@/lib/moving-values";

export function ScreenMotion({ children }: { children: ReactNode }) {
  const location = useLocation();
  const index = window.history.state?.idx ?? 0;
  const previous = useRef(index);
  const meter = useRef<Meter | null>(null);

  useLayoutEffect(() => {
    const back = index < previous.current || location.state?.backward;
    tell("arrival", "--screen-direction", back ? -1 : 1);
    previous.current = index;
    if (!document.querySelector("[data-step-fill]")) meter.current = null;
  }, [index, location]);

  return <MeterContext.Provider value={meter}>{children}</MeterContext.Provider>;
}
