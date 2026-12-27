import type { Flight } from "./wheel-stack";

/* ---------------------------------------------------------------------------
   A MOVEMENT KNOWN IN ADVANCE, played by the browser's compositor.

   Once a finger lets go, everything that follows is decided. Written into the
   page frame by frame, it would depend on a script running on time at every
   frame; given whole to the browser as a transform / opacity animation, it is
   drawn at the screen's own rate and nothing the page does meanwhile can make
   it stutter. It stays interruptible: whoever plays it knows the course, so
   catching it reads the position from the clock instead of asking the page.
   ------------------------------------------------------------------------ */

export type Part = { el: HTMLElement; frames: Keyframe[] };

/** Plays every part on ONE clock, begun at `start` (ms, document timeline),
    and holds the end until `stop`. Null where the browser cannot. */
export function play(parts: readonly Part[], duration: number, start: number): Flight | null {
  const clock = document.timeline;
  if (!clock || typeof Element.prototype.animate !== "function") return null;
  const animations = parts.map(({ el, frames }) => {
    const animation = el.animate(frames, { duration, easing: "linear", fill: "both" });
    animation.startTime = start;
    return animation;
  });
  return {
    elapsed: () => Math.max(0, (Number(clock.currentTime ?? start) - start) / 1000),
    stop: () => animations.forEach((animation) => animation.cancel()),
  };
}

/**
 * The samples worth keeping. `tracks` are values sampled at the same moments;
 * between two kept samples each is a straight line, never further from the
 * real one than its tolerance. The first and the last are always kept.
 */
export function keySamples(tracks: readonly { values: readonly number[]; within: number }[], count: number, longest = 24): number[] {
  const kept = [0];
  let from = 0;
  const straight = (to: number) => tracks.every(({ values, within }) => {
    const slope = (values[to] - values[from]) / (to - from);
    for (let i = from + 1; i < to; i++) if (Math.abs(values[from] + slope * (i - from) - values[i]) > within) return false;
    return true;
  });
  while (from < count - 1) {
    let to = from + 1;
    while (to + 1 < count && to + 1 - from <= longest && straight(to + 1)) to++;
    kept.push(to);
    from = to;
  }
  return kept;
}
