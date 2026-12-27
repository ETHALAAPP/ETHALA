/* Which way a finger is going, decided once and kept free of the DOM. Shared
   by everything that is dragged: the pages (`layout/deck`), the rows
   (`SwipeRow`) and the sheets (`sheet-drag`). Vertical wins when in doubt:
   that is reading. */

export const GESTURE = {
  /** Movement before the gesture is read as horizontal or vertical (px). */
  lock: 10,
  /** Horizontal must win by this much to claim the gesture. */
  ratio: 1.4,
  /** A touch starting this close to the screen's side is the system's Back. */
  edge: 20,
} as const;

export type Axis = "pending" | "x" | "y";

export function lockAxis(dx: number, dy: number, lock: number = GESTURE.lock): Axis {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) < lock) return "pending";
  return ax > ay * GESTURE.ratio ? "x" : "y";
}
