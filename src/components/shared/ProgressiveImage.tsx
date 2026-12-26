import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { performanceTier } from "@/lib/performance";

/**
 * A picture that arrives: its tiny preview, blurred, stands in the exact box
 * at once, then the picture itself comes into focus over it. One element,
 * the same size throughout, so nothing around it moves. A picture the browser
 * already holds is simply there: no blur is played for it.
 */
export const ProgressiveImage = forwardRef<HTMLImageElement, ImgHTMLAttributes<HTMLImageElement> & { preview?: string | null; fit?: "contain" | "cover" }>(
  function ProgressiveImage({ preview, fit = "contain", style, onLoad, ...props }, outer) {
    const img = useRef<HTMLImageElement>(null);
    useImperativeHandle(outer, () => img.current!);
    const [arrived, setArrived] = useState(!preview);
    useLayoutEffect(() => {
      if (img.current?.complete && img.current.naturalWidth > 0) setArrived(true);
    }, []);
    const waiting: CSSProperties | undefined = arrived
      ? undefined
      : { backgroundImage: `url("${preview}")`, backgroundSize: fit, backgroundPosition: "center", backgroundRepeat: "no-repeat", filter: "blur(8px)" };
    return (
      <img
        ref={img}
        {...props}
        data-arrived={arrived || undefined}
        style={{ ...style, ...waiting }}
        onLoad={(e) => {
          if (!arrived) {
            setArrived(true);
            if (!motionReduced() && performanceTier() === "full") {
              e.currentTarget.animate([{ filter: "blur(8px)" }, { filter: "blur(0)" }], { duration: MOTION.sheet, easing: EASE_MOVE });
            }
          }
          onLoad?.(e);
        }}
      />
    );
  },
);
