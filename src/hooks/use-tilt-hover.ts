import { useEffect, useRef, type PointerEvent } from "react";
import "@/components/shared/tilt-hover.css";

/**
 * The welcome cards' 3D hover tilt and border reveal, for any card built as
 * `.tilt-link` > `.tilt-face` (+ `.tilt-glow` > span > `.tilt-spot`).
 * Mouse only; touch and pen clear it. The hit area stays flat while the face
 * tilts, so the pointer never feeds back into its own measurement.
 */
function updateHover(link: HTMLElement, clientX: number, clientY: number) {
  const rect = link.getBoundingClientRect();
  const left = clientX - rect.left;
  const top = clientY - rect.top;
  const x = Math.max(0, Math.min(1, left / rect.width));
  const y = Math.max(0, Math.min(1, top / rect.height));
  const scale = Math.min(16, 10 / Math.hypot(x - 0.5, y - 0.5));
  const face = link.querySelector<HTMLElement>(".tilt-face");
  const spot = link.querySelector<HTMLElement>(".tilt-spot");
  if (!link.hasAttribute("data-mouse")) link.setAttribute("data-mouse", "");
  face?.style.setProperty("--journey-tilt", `rotateX(${(0.5 - y) * scale}deg) rotateY(${(x - 0.5) * scale}deg)`);
  if (spot) spot.style.transform = `translate3d(${left}px, ${top}px, 0)`;
}

export function useTiltHover() {
  const frame = useRef<number | null>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  function clear(event: PointerEvent<HTMLElement>) {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    event.currentTarget.removeAttribute("data-mouse");
  }

  function track(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return clear(event);
    const link = event.currentTarget;
    pointer.current.x = event.clientX;
    pointer.current.y = event.clientY;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      updateHover(link, pointer.current.x, pointer.current.y);
    });
  }

  return { onPointerMove: track, onPointerEnter: track, onPointerLeave: clear, onPointerCancel: clear };
}
