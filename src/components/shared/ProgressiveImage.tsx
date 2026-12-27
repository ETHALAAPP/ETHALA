import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { performanceTier } from "@/lib/performance";
import { arriving, wasSeen } from "@/lib/seen-images";

/** Waited for less than this, a picture is simply there: coming into focus is
    for one that was really on its way (ms). */
const WAITED = 120;

/**
 * A picture that arrives: its tiny preview, blurred, stands in the exact box
 * at once, then the picture itself comes into focus over it. One element,
 * the same size throughout, so nothing around it moves. A picture the browser
 * already holds, or gives at once, is simply there: no blur is played for it,
 * and none is played twice (`lib/seen-images`).
 */
export const ProgressiveImage = forwardRef<HTMLImageElement, ImgHTMLAttributes<HTMLImageElement> & { preview?: string | null; fit?: "contain" | "cover" }>(
  function ProgressiveImage({ preview, fit = "contain", style, onLoad, loading, decoding, src, ...props }, outer) {
    const img = useRef<HTMLImageElement>(null);
    const asked = useRef(0);
    useImperativeHandle(outer, () => img.current!);
    const [arrived, setArrived] = useState(() => !preview || wasSeen(src));
    /* Asked for once: a picture is not asked for again because it has come. */
    const [how] = useState(() => ({ ...arriving(src, loading === "lazy"), ...(wasSeen(src) || !decoding ? {} : { decoding }) }));
    useLayoutEffect(() => {
      asked.current = performance.now();
      if (img.current?.complete && img.current.naturalWidth > 0) setArrived(true);
    }, []);
    const waiting: CSSProperties | undefined = arrived
      ? undefined
      : { backgroundImage: `url("${preview}")`, backgroundSize: fit, backgroundPosition: "center", backgroundRepeat: "no-repeat", filter: "blur(8px)" };
    return (
      <img
        ref={img}
        {...how}
        src={src}
        {...props}
        data-arrived={arrived || undefined}
        style={{ ...style, ...waiting }}
        onLoad={(e) => {
          if (!arrived) {
            setArrived(true);
            if (performance.now() - asked.current > WAITED && !motionReduced() && performanceTier() === "full") {
              e.currentTarget.animate([{ filter: "blur(8px)" }, { filter: "blur(0)" }], { duration: MOTION.sheet, easing: EASE_MOVE });
            }
          }
          onLoad?.(e);
        }}
      />
    );
  },
);
