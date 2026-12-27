import { DECK, plot, settle } from "./deck-motion";
import { lockAxis } from "./gesture-axis";

/* ---------------------------------------------------------------------------
   THE PHYSICS OF A SHEET — kept free of the DOM so it is tested.

   A sheet rises from the bottom edge and is taken back down by a finger
   (`lib/sheet-drag.ts`). `y` is how far it stands under its raised place, in
   pixels: 0 raised, `travel` out of sight. As for the pages (`deck-motion`),
   every position is a function of time, never of a number of frames.
   ------------------------------------------------------------------------ */

export const SHEET = {
  /** Movement before a touch is read (px). Short: the browser decides whether
      it scrolls at the first move it is given. */
  lock: 4,
  /** Released faster than this (px/ms), it goes where the finger was going. */
  flick: 0.45,
  /** A finger that lifts this close to where it touched has thrown nothing (px). */
  thrown: 14,
  /** Released slower, it changes place past this share of its height. */
  share: 0.36,
} as const;

/** 0: raised. 1: out of sight. */
export type Rest = 0 | 1;

/**
 * Whose finger it is, asked at each move until it is known. What the finger
 * is on keeps scrolling: the sheet is taken only by a downward pull with
 * nothing left to scroll back above (`atTop`), or upward when it is lowered.
 */
export function pullOf(dx: number, dy: number, atTop: boolean, from: Rest = 0): "wait" | "sheet" | "content" {
  const axis = lockAxis(dx, dy, SHEET.lock);
  if (axis === "pending") return "wait";
  return axis === "y" && atTop && (from === 0 ? dy > 0 : dy < 0) ? "sheet" : "content";
}

/** Where a release takes it. The speed decides when there is one, in both
    directions, so a sheet pushed back up stays; the place otherwise. */
export function restOf(y: number, speed: number, travel: number, from: Rest): Rest {
  const moved = Math.abs(y - from * travel);
  if (Math.abs(speed) >= SHEET.flick && moved >= SHEET.thrown) return speed > 0 ? 1 : 0;
  return moved >= travel * SHEET.share ? (from === 0 ? 1 : 0) : from;
}

/**
 * The movement after the finger, one position every `DECK.sample`, begun at
 * the finger's own speed. Leaving, it aims past the edge and stops there: a
 * spring slows down as it arrives, and nobody sees it arrive.
 */
export function sheetCourse(from: number, to: Rest, speed: number, travel: number): number[] {
  if (to === 0) return plot(settle(from, 0, speed));
  const course = plot(settle(from, travel * 1.12, Math.max(0, speed)));
  const out = course.findIndex((y) => y >= travel);
  return [...(out < 0 ? course : course.slice(0, out)), travel];
}

/** Where the sheet stood, and how dark the veil was, when a finger took it. */
export type Held = { y: number; veil: number };

/**
 * How dark the veil behind the sheet is under a finger: whole when the sheet
 * is raised, gone when it is. Let go, the veil has a pace of its own
 * (`lib/sheet-drag`) and is not where the sheet's place would put it; caught
 * then, it goes on from what is on the screen, to the same two ends.
 */
export function veilOf(y: number, travel: number, held: Held = { y: 0, veil: 1 }): number {
  if (y === held.y) return held.veil;
  return y > held.y ? Math.max(0, (held.veil * (travel - y)) / (travel - held.y)) : 1 - ((1 - held.veil) * y) / held.y;
}

/** How long a course takes (ms). */
export const courseSpan = (course: readonly number[]) => Math.max(1, course.length - 1) * DECK.sample;
