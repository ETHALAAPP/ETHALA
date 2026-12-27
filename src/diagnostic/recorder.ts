import { screenOf, type Gesture } from "./summary";

/* Listens to the finger and counts the page's frames, only around a gesture:
   from the touch until the movement it left has ended. It reads no layout and
   writes nothing, so what it measures is what happens without it. */

/** What a finger can take, nearest first. */
const SURFACES: readonly (readonly [string, string])[] = [
  ["map", ".maplibregl-map"], ["sheet handle", "[data-sheet-grip]"], ["sheet", "[data-sheet]"], ["welcome footer", ".welcome-footer"],
  ["row swipe", ".swipe-row"], ["card stack", ".sitter-list"], ["navigation", ".workspace-bar, .app-header"], ["pages", ".deck"],
];
const surfaceOf = (target: EventTarget | null) =>
  (target instanceof Element && SURFACES.find(([, find]) => target.closest(find))?.[0]) || "page";

/** After the lift: until the page has been still this long, at most `LONGEST`. */
const TAIL = 700, LONGEST = 1600;
const MOST = 200;

export function record(onGesture: (gestures: readonly Gesture[]) => void) {
  const gestures: Gesture[] = [];
  let now: Gesture | null = null, held = false, lifted = 0, frame = 0, last = 0;
  let from = { at: 0, x: 0, y: 0 }, point = { x: 0, y: 0 }, way = { x: 0, y: 0 }, unanswered = 0;
  /** The same clock as the frames, wherever the browser counts from. */
  const clock = (e: Event) => (e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp);

  const close = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (now && now.under.length + now.after.length > 2) {
      gestures.push(now);
      if (gestures.length > MOST) gestures.shift();
      onGesture(gestures);
    }
    now = null;
  };
  const tick = (time: number) => {
    if (!now) return;
    if (last) (held ? now.under : now.after).push(Math.round((time - last) * 10) / 10);
    last = time;
    if (unanswered) {
      now.answered.push(Math.round(Math.max(0, performance.now() - unanswered) * 10) / 10);
      unanswered = 0;
    }
    if (!held && time - lifted > (document.getAnimations?.().some((a) => a.playState === "running" && a.effect?.getTiming().iterations === 1) ? LONGEST : TAIL)) return close();
    frame = requestAnimationFrame(tick);
  };

  const down = (e: TouchEvent) => {
    if (held) return;
    if (now) close();
    const touch = e.changedTouches[0];
    now = { screen: screenOf(location.pathname, location.search), surface: surfaceOf(e.target), held: 0, travel: 0, turns: 0, moves: 0, under: [], after: [], heard: [], answered: [] };
    held = true;
    last = unanswered = 0;
    point = { x: touch.clientX, y: touch.clientY };
    from = { at: clock(e), ...point };
    way = { x: 0, y: 0 };
    frame = requestAnimationFrame(tick);
  };
  const move = (e: TouchEvent) => {
    if (!now || !held) return;
    const touch = e.changedTouches[0], at = clock(e), dx = touch.clientX - point.x, dy = touch.clientY - point.y;
    now.moves++;
    now.heard.push(Math.round(Math.max(0, performance.now() - at) * 10) / 10);
    unanswered ||= at;
    now.travel += Math.hypot(dx, dy);
    const [d, w] = Math.abs(dx) > Math.abs(dy) ? [dx, way.x] : [dy, way.y];
    if (Math.abs(d) >= 1 && w && Math.sign(d) !== Math.sign(w)) now.turns++;
    if (Math.abs(dx) >= 1) way.x = dx;
    if (Math.abs(dy) >= 1) way.y = dy;
    point = { x: touch.clientX, y: touch.clientY };
  };
  const up = (e: TouchEvent) => {
    if (!now || !held || e.touches.length) return;
    held = false;
    lifted = performance.now();
    now.held = Math.round(clock(e) - from.at);
    now.travel = Math.round(now.travel);
  };
  const listen = { capture: true, passive: true } as const;
  window.addEventListener("touchstart", down, listen);
  window.addEventListener("touchmove", move, listen);
  window.addEventListener("touchend", up, listen);
  window.addEventListener("touchcancel", up, listen);
  return {
    clear() { gestures.length = 0; onGesture(gestures); },
    stop() {
      now = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("touchstart", down, listen);
      window.removeEventListener("touchmove", move, listen);
      window.removeEventListener("touchend", up, listen);
      window.removeEventListener("touchcancel", up, listen);
    },
  };
}

/** The screen's own rhythm: its frames for a second, with nothing to draw. */
export const restFrames = () => new Promise<number[]>((done) => {
  const frames: number[] = [];
  let last = 0;
  const tick = (time: number) => {
    if (last) frames.push(time - last);
    last = time;
    if (frames.reduce((sum, f) => sum + f, 0) < 1000) requestAnimationFrame(tick);
    else done(frames);
  };
  requestAnimationFrame(tick);
});
