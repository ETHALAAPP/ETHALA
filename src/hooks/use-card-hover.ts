import { useEffect, useRef, type PointerEvent } from "react";
import "@/components/shared/card-hover.css";

// The hit area stays flat while the face tilts, so the pointer position
// never feeds back into its own measurement.
export function useCardHover(onLeave?: () => void) {
  const frame = useRef<number | null>(null);
  function cancelFrame() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }
  useEffect(() => cancelFrame, []);
  function leave(event: PointerEvent<HTMLElement>) {
    cancelFrame();
    event.currentTarget.removeAttribute("data-mouse");
    onLeave?.();
  }
  function move(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const { currentTarget: row, clientX, clientY } = event;
    cancelFrame();
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const rect = row.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const dx = x / rect.width - .5, dy = y / rect.height - .5;
      const scale = 10 / Math.max(.5, Math.hypot(dx, dy));
      row.dataset.mouse = "";
      row.querySelector<HTMLElement>(".card-face")!.style.setProperty("--card-tilt", `rotateX(${-dy * scale}deg) rotateY(${dx * scale}deg)`);
      row.querySelector<HTMLElement>(".card-shine i")!.style.transform = `translate3d(${x}px,${y}px,0)`;
    });
  }

  return { onPointerMove: move, onPointerLeave: leave, onPointerCancel: leave };
}
