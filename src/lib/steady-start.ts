/* ---------------------------------------------------------------------------
   A STEADY START — a movement never begins in the middle.

   A screen that arrives is painted while its movement has already begun, and
   on a phone that takes the time of six to fifteen frames. Nothing is shown
   meanwhile, but the movement's clock goes on: the next frame showed it more
   than half done. Closing a card, the bar at the top was there at once.

   So the first frames are counted one by one: however long one took, it moves
   the clock by a frame. Once they come regularly the browser has the movement
   back, at the place it had reached, and nothing here runs any more.
   ------------------------------------------------------------------------ */

/** What one frame counts for at the start, on a screen that keeps up. */
const FRAME = 17;
/** Longer than this, the screen was being painted. */
const LATE = 40;
/** That many regular frames, one after the other: it is painted. */
const REGULAR = 5;
/** And never more than this many held. */
const MOST = 16;
/** No frame at all for this long: the page is not being drawn, and must still
    arrive. Whoever waits for a movement by the clock waits this much longer. */
export const STEADY_MOST = 1000;

/**
 * What the last frame counts for, given how long the last three took. One that
 * was long among short ones was a freeze; three long ones in a row are the pace
 * of a slow screen, and the movement keeps its own duration there.
 */
export function steadyStep(took: number[]): { counts: number; regular: boolean } {
  const pace = took.length < 3 ? FRAME : Math.max(FRAME, Math.min(...took.slice(-3)));
  const last = took[took.length - 1];
  return { counts: Math.min(last, pace), regular: last <= Math.max(LATE, pace * 1.5) };
}

export function steadyStart(parts: Animation[]) {
  let mine = true;
  const held = () => mine && parts.every((part) => part.playState === "paused");
  /* Not at zero: turned back from there, a movement would start at its end. */
  let at = 1, before = 0, regular = 0, late = 0;
  const took: number[] = [];
  const end = Math.max(...parts.map((part) => Number(part.effect?.getComputedTiming().endTime ?? 0)));
  const show = () => parts.forEach((part) => { part.currentTime = at; });
  const release = () => {
    window.clearTimeout(late);
    const now = document.timeline.currentTime;
    /* From this very place and moment: `play()` would wait one more frame. */
    if (held()) parts.forEach((part) => { if (now === null) part.play(); else part.startTime = Number(now) - at; });
    mine = false;
  };
  const wait = () => {
    window.clearTimeout(late);
    late = window.setTimeout(release, STEADY_MOST);
  };
  parts.forEach((part) => part.pause());
  show();
  wait();
  const step = (now: number) => {
    /* Turned back, caught or ended: it belongs to whoever did it. */
    if (!held()) return window.clearTimeout(late);
    if (before) {
      took.push(now - before);
      const last = steadyStep(took);
      at += last.counts;
      regular = last.regular ? regular + 1 : 0;
      show();
    }
    before = now;
    if (regular >= REGULAR || took.length >= MOST || at >= end) return release();
    wait();
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** The pictures of the running view transition. */
export const pictures = () =>
  document.getAnimations().filter((part) => (part.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition"));

/** The same for one screen giving way to another. */
export function steadyTransition(transition: { ready: Promise<unknown> }) {
  transition.ready.then(() => {
    const parts = pictures();
    if (parts.length) steadyStart(parts);
  }, () => { /* Skipped: nothing moves. */ });
}
