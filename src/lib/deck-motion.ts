/* ---------------------------------------------------------------------------
   THE DECK'S PHYSICS — kept free of the DOM so it is tested.

   Neighbouring pages lie side by side and a finger moves them (see
   `components/layout/deck`). Everything here is in physical pixels: `x` is
   how far the current page stands from its place, negative when it moved to
   the left and uncovered the page on its right. Time is in milliseconds, and
   every position is a function of time, never of a number of frames: the
   movement is the same at 60, 90, 120 or 144 Hz.
   ------------------------------------------------------------------------ */

export const DECK = {
  /** Released faster than this (px/ms), the page goes where the finger was going. */
  flick: 0.3,
  /** A finger that lifts this close to where it touched has thrown nothing (px). */
  thrown: 24,
  /** Released slower, it goes to the nearer page past this share of the width. */
  share: 0.4,
  /** Natural frequency of the release spring (1/ms): lands in about 0.35 s. */
  omega: 0.019,
  /** The finger's speed is read over its last moments only (ms). */
  window: 80,
  /** A finger that rested this long before lifting has no speed (ms). */
  rest: 60,
  /** Closer than this to its place, a page has landed (px). */
  landed: 0.5,
  /** A touch this close to landing finds the page landed (px). */
  nearly: 24,
  /** The landing is plotted at this interval (ms). */
  sample: 1000 / 120,
  /** How much of the pull the end of the deck gives. */
  give: 0.5,
} as const;

/** Beyond the last page: it follows, less and less, and never leaves the screen. */
export function resist(pull: number, width: number): number {
  const d = Math.abs(pull);
  return (Math.sign(pull) * (d * DECK.give * width)) / (width + DECK.give * d) || 0;
}

/** Where the current page stands for a finger that moved by `dx`. */
export function pageOffset(dx: number, width: number, left: boolean, right: boolean): number {
  if (dx > 0 && !left) return resist(dx, width);
  if (dx < 0 && !right) return resist(dx, width);
  return Math.max(-width, Math.min(width, dx));
}

/**
 * Which page a release lands on: +1 the one on the right, −1 the one on the
 * left, 0 the one it started from. The speed decides when there is one — in
 * both directions, so a page pulled back is let go back — the place otherwise.
 */
export function landing(x: number, speed: number, width: number, left: boolean, right: boolean): -1 | 0 | 1 {
  const side = x < 0 ? 1 : -1;
  if (x === 0 || !(side === 1 ? right : left)) return 0;
  if (Math.abs(speed) >= DECK.flick) return Math.sign(speed) === -side ? side : 0;
  return Math.abs(x) >= width * DECK.share ? side : 0;
}

export type Settle = (ms: number) => { x: number; done: boolean };

/**
 * The movement after the finger: a critically damped spring from `from` to
 * `to`, starting at the finger's own speed. It is stiffened when that speed
 * would carry it past its place, so a page never shows what is beyond it.
 */
export function settle(from: number, to: number, speed: number): Settle {
  const d = from - to;
  if (Math.abs(d) < DECK.landed) return () => ({ x: to, done: true });
  const closing = Math.sign(speed) === -Math.sign(d) ? Math.abs(speed / d) : 0;
  const omega = Math.max(DECK.omega, closing);
  const b = speed + omega * d;
  return (ms) => {
    const t = Math.max(0, ms);
    const left = (d + b * t) * Math.exp(-omega * t);
    const done = t > 0 && Math.abs(left) < DECK.landed;
    return { x: done ? to : to + left, done };
  };
}

/** A landing from its start to its place: one position every `DECK.sample`. */
export function plot(path: Settle): number[] {
  const course = [path(0).x];
  for (let i = 1; i < 1000; i += 1) {
    const { x, done } = path(i * DECK.sample);
    course.push(x);
    if (done) break;
  }
  return course;
}

/** The finger's speed as it lifts, from its last moments. */
export function speedometer() {
  let samples: { x: number; t: number }[] = [];
  return {
    add(x: number, t: number) {
      samples.push({ x, t });
      samples = samples.filter((s) => t - s.t <= DECK.window);
    },
    read(now: number): number {
      const last = samples[samples.length - 1], first = samples[0];
      if (!last || last === first || now - last.t > DECK.rest) return 0;
      return (last.x - first.x) / Math.max(1, last.t - first.t);
    },
  };
}
