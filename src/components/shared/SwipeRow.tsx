import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { armAt, follow, release, SWIPE_ROW } from "@/lib/swipe-row";
import { lockAxis } from "@/lib/gesture-axis";
import { cn } from "@/lib/utils";

import "./swipe-row.css";

export type SwipeAction = {
  label: string;
  icon: React.ElementType;
  tone?: "primary" | "destructive";
  /** Done by a full swipe, or by a tap once the row rests open. Something
      that cannot be taken back asks first, exactly as its button does. */
  onAction: () => void;
};

/* One row open at a time, in the whole page. */
let closeOpen: (() => void) | null = null;

/**
 * SWIPE TO ACTION (rule 05) — a row whose action is uncovered by a finger.
 *
 * It is a shortcut, never the only way: every action given here has a button
 * somewhere a mouse, a keyboard and a screen reader reach, so the pane is
 * hidden from them. Only touch and pen drag; a mouse selects and clicks as
 * always. The position is written on the element, not in state: the row can
 * be caught again anywhere on its way.
 */
export default function SwipeRow({ action, className, children }: { action: SwipeAction | null; className?: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLButtonElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; from: number; axis: "pending" | "x" | "y"; width: number; side: 1 | -1; last: number; at: number; speed: number } | null>(null);
  const offset = useRef(0);
  /* The click that ends a drag is not a tap on what is under it. */
  const swallow = useRef(false);
  const closeRef = useRef(() => {});

  const place = (to: number, settle: boolean) => {
    const el = face.current, box = row.current;
    if (!el || !box) return;
    offset.current = to;
    /* Known from the finger's first touch: asked at every move, it had the
       browser work the page out again in the middle of the gesture. */
    const side = drag.current?.side ?? (getComputedStyle(box).direction === "rtl" ? 1 : -1);
    el.style.transition = settle && !motionReduced() ? `transform ${MOTION.panel}ms ${EASE_MOVE}` : "none";
    el.style.transform = to ? `translateX(${to * side}px)` : "";
    /* The pane is exactly as wide as what is uncovered; its picture grows
       with it until the action is within reach. */
    pane.current?.style.setProperty("--uncovered", `${Math.max(0, to)}px`);
    mark.current?.style.setProperty("--reach", String(Math.min(1, Math.max(0, to) / SWIPE_ROW.rest)));
    box.toggleAttribute("data-uncovered", to > 0);
    box.toggleAttribute("data-settling", settle);
  };
  const close = () => {
    place(0, true);
    row.current?.removeAttribute("data-armed");
    if (closeOpen === closeRef.current) closeOpen = null;
  };
  closeRef.current = close;
  useEffect(() => {
    const mine = closeRef;
    return () => { if (closeOpen === mine.current) closeOpen = null; };
  }, []);

  if (!action) return <>{children}</>;

  const act = () => {
    close();
    action.onAction();
  };

  const down = (e: PointerEvent) => {
    swallow.current = false;
    if (e.pointerType === "mouse" || !e.isPrimary || !face.current || !row.current) return;
    if (closeOpen && closeOpen !== closeRef.current) closeOpen();
    const side = getComputedStyle(row.current).direction === "rtl" ? 1 : -1;
    /* Where it is ON SCREEN, so a row on its way back is caught there. */
    const matrix = new DOMMatrixReadOnly(getComputedStyle(face.current).transform);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: matrix.m41 * side, axis: "pending", width: row.current.offsetWidth, side, last: e.clientX, at: e.timeStamp, speed: 0 };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || d.axis === "y") return;
    if (d.axis === "pending") {
      d.axis = lockAxis(e.clientX - d.x, e.clientY - d.y);
      /* Nothing to uncover on that side: the finger is moving the page. */
      if (d.axis === "x" && d.from <= 0 && (e.clientX - d.x) * d.side < 0) d.axis = "y";
      if (d.axis !== "x") return;
      row.current!.setPointerCapture(e.pointerId);
      /* From here, so the row does not jump by what was needed to decide. */
      d.x = e.clientX;
    }
    const dt = e.timeStamp - d.at;
    if (dt > 0) d.speed = 0.6 * (((e.clientX - d.last) * d.side) / dt) + 0.4 * d.speed;
    d.last = e.clientX;
    d.at = e.timeStamp;
    const to = follow(d.from + (e.clientX - d.x) * d.side, d.width);
    place(to, false);
    const armed = to >= armAt(d.width);
    if (armed !== row.current!.hasAttribute("data-armed")) {
      row.current!.toggleAttribute("data-armed", armed);
      if (armed) navigator.vibrate?.(8);
    }
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || d.axis !== "x") return;
    const still = e.timeStamp - d.at > 80 ? 0 : d.speed;
    const then = e.type === "pointercancel" ? "close" : release(offset.current, still, d.width);
    /* Before the swallowing starts: the action may itself be a click, on the
       button this row already has. */
    if (then === "act") act();
    else if (then === "close") close();
    else {
      place(SWIPE_ROW.rest, true);
      row.current?.removeAttribute("data-armed");
      closeOpen = closeRef.current;
    }
    swallow.current = true;
  };

  const Icon = action.icon;
  return (
    <div
      ref={row}
      data-swipe-ignore=""
      className={cn("swipe-row", className)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => {
        const onPane = e.target instanceof Element && e.target.closest(".swipe-pane");
        if (swallow.current || (offset.current > 0 && !onPane)) {
          e.preventDefault();
          e.stopPropagation();
          if (!swallow.current) close();
        }
        swallow.current = false;
      }}
    >
      <button ref={pane} type="button" tabIndex={-1} aria-hidden="true" data-tone={action.tone ?? "primary"} className="swipe-pane" onClick={act}>
        <span ref={mark} className="swipe-pane-mark">
          <Icon className="size-5" />
          <span>{action.label}</span>
        </span>
      </button>
      <div ref={face} className="swipe-face">{children}</div>
    </div>
  );
}
