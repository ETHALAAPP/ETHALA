/* ---------------------------------------------------------------------------
   SWIPE TO ACTION (rule 05) — the decision, kept free of the DOM.

   A row dragged towards its start uncovers one action at its end. The pane
   grows with the finger; past `REST` it can be left open and the action
   tapped; past the arming line, letting go does it. `offset` is always the
   distance uncovered, 0 or more, whatever the reading direction.
   ------------------------------------------------------------------------ */

export const SWIPE_ROW = {
  /** The width left open: a comfortable target. */
  rest: 88,
  /** A full swipe does the action from this share of the row… */
  armShare: 0.5,
  /** …and never past this many pixels, so a tablet's row is no harder. */
  armMax: 220,
  /** A flick (px/ms) counts for this many milliseconds of travel. */
  throwMs: 120,
} as const;

export const armAt = (width: number) => Math.min(SWIPE_ROW.armMax, Math.max(SWIPE_ROW.rest + 24, width * SWIPE_ROW.armShare));

/** Where the row stands under the finger: it follows exactly while it has
    something to show, and resists when pulled the other way or too far. */
export function follow(raw: number, width: number): number {
  if (raw < 0) return -Math.min(16, Math.sqrt(-raw) * 1.6);
  const far = Math.max(armAt(width) + 40, width * 0.72);
  return raw <= far ? raw : far + Math.sqrt(raw - far) * 2;
}

export type Release = "act" | "open" | "close";

/** What letting go means. `speed` in px/ms, positive when uncovering. */
export function release(offset: number, speed: number, width: number): Release {
  if (offset >= armAt(width) && speed > -0.2) return "act";
  /* A throw alone opens; it never does the action: that asks for distance. */
  const landing = offset + speed * SWIPE_ROW.throwMs;
  return landing >= SWIPE_ROW.rest * 0.55 ? "open" : "close";
}
