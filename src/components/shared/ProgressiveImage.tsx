import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { performanceTier } from "@/lib/performance";
import { arriving, wasSeen } from "@/lib/seen-images";

/** Waited for less than this, a picture is simply there: its preview, and
    coming into focus, are for one that is really on its way (ms). */
const WAITED = 120;

/**
 * A picture that arrives. Its box has its size from the start, so nothing
 * around it moves. One the browser holds, or gives at once, is simply there;
 * one that has to be waited for has its tiny preview, blurred, stand in until
 * it is ready to be drawn, then comes into focus over it, once in a visit
 * (`lib/seen-images`).
 */
export const ProgressiveImage = forwardRef<HTMLImageElement, ImgHTMLAttributes<HTMLImageElement> & { preview?: string | null; fit?: "contain" | "cover" }>(
  function ProgressiveImage({ preview, fit = "contain", style, onLoad, loading, decoding, src, ...props }, outer) {
    const img = useRef<HTMLImageElement>(null);
    useImperativeHandle(outer, () => img.current!);
    const candidate = props.srcSet ? props.sizes : undefined;
    const [stage, setStage] = useState<"coming" | "waited" | "here">(() => (!preview || wasSeen(src, candidate) ? "here" : "coming"));
    /* Asked for once: a picture is not asked for again because it has come. */
    const [how] = useState(() => ({ ...arriving(src, loading === "lazy", candidate), ...(wasSeen(src, candidate) || !decoding ? {} : { decoding }) }));
    useLayoutEffect(() => {
      if (stage !== "coming") return;
      if (img.current?.complete && img.current.naturalWidth > 0) return setStage("here");
      const id = window.setTimeout(() => setStage((now) => (now === "coming" ? "waited" : now)), WAITED);
      return () => window.clearTimeout(id);
    }, [stage]);
    const waiting: CSSProperties | undefined = stage === "waited"
      ? { backgroundImage: `url("${preview}")`, backgroundSize: fit, backgroundPosition: "center", backgroundRepeat: "no-repeat", filter: "blur(8px)" }
      : undefined;
    return (
      <img
        ref={img}
        {...how}
        src={src}
        {...props}
        data-arrived={stage === "here" || undefined}
        style={{ ...style, ...waiting }}
        onLoad={(e) => {
          const picture = e.currentTarget;
          onLoad?.(e);
          if (stage === "here") return;
          /* The preview leaves when the picture can be drawn in its place, not
             when its file is here: between the two there would be nothing. */
          const here = () => {
            if (!picture.isConnected) return;
            const blurred = picture.style.filter !== "";
            setStage("here");
            if (blurred && !motionReduced() && performanceTier() === "full") {
              picture.animate([{ filter: "blur(8px)" }, { filter: "blur(0)" }], { duration: MOTION.sheet, easing: EASE_MOVE });
            }
          };
          picture.decode().then(here, here);
        }}
      />
    );
  },
);
