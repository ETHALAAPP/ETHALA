/** How long a screen may take to reach its height (its code, images, a
    measured map column) before the position is left as it is. */
const HOLD_MS = 1500;
const GESTURES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

let held: (() => void) | null = null;
let release = () => {};

/**
 * Put the page back where it was. The screen may still be shorter than it
 * will be, so the position is held while it grows — and given up at the
 * first gesture: the person is already going somewhere else.
 *
 * `placed`: whoever moved the page puts it there itself, in this same task
 * (a finger landing on a page, `use-deck-gesture`). It is only held.
 */
export function restoreScroll(top: number, placed = false) {
  release();
  const go = () => window.scrollTo({ top, behavior: "instant" });
  if (!placed) go();
  if (top <= 0) return;
  const observer = new ResizeObserver(go);
  const stop = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    GESTURES.forEach((name) => window.removeEventListener(name, stop));
    held = null;
    release = () => {};
  };
  const timer = window.setTimeout(stop, HOLD_MS);
  observer.observe(document.body);
  GESTURES.forEach((name) => window.addEventListener(name, stop, { passive: true }));
  held = go;
  release = stop;
}

/** The screen has just arrived: apply a held position now, before a
    transition takes its picture of the page. */
export const settleScroll = () => held?.();
