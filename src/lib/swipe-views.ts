/* ---------------------------------------------------------------------------
   SWIPE BETWEEN VIEWS — the decision, kept free of the DOM so it is tested.

   On a phone, a horizontal swipe on the content of a screen with a views bar
   (Mes animaux / Explorer, Reçues / Envoyées / Validées, Conversations /
   Notifications) moves to the neighbouring view, exactly as a tap on its tab
   would: same address, same slide. The finger moving left brings the view on
   the right — the content follows the finger — in both directions of reading,
   because the neighbour is found by where the tabs sit on screen.
   ------------------------------------------------------------------------ */

export const SWIPE = {
  /** Movement before the gesture is read as horizontal or vertical. */
  lock: 10,
  /** Horizontal must win by this much to claim the gesture. */
  ratio: 1.4,
  /** A slow swipe commits past this share of the width… */
  distanceShare: 0.18,
  /** …but never under this many pixels. */
  minDistance: 64,
  /** A quick flick commits from here… */
  flickDistance: 32,
  /** …at this speed (px/ms). */
  flickSpeed: 0.45,
  /** A touch starting this close to the screen's side is the system's Back. */
  edge: 20,
} as const;

export type Axis = "pending" | "x" | "y";

/** Which way a gesture goes once it has moved enough to say. */
export function lockAxis(dx: number, dy: number): Axis {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) < SWIPE.lock) return "pending";
  return ax > ay * SWIPE.ratio ? "x" : "y";
}

/**
 * Whether a finished horizontal gesture changes view, and towards which
 * physical side: +1 the tab on the right, −1 the one on the left, 0 none.
 */
export function swipeStep(dx: number, dy: number, ms: number, width: number): -1 | 0 | 1 {
  const ax = Math.abs(dx);
  if (ax <= Math.abs(dy) * SWIPE.ratio) return 0;
  const far = ax >= Math.max(SWIPE.minDistance, width * SWIPE.distanceShare);
  const flick = ax >= SWIPE.flickDistance && ax / Math.max(ms, 1) >= SWIPE.flickSpeed;
  if (!far && !flick) return 0;
  return dx < 0 ? 1 : -1;
}

/** The tab to select, from the tabs' left edges on screen and the current one. */
export function neighbourTab(lefts: number[], current: number, step: -1 | 1): number | null {
  const order = lefts.map((left, index) => ({ left, index })).sort((a, b) => a.left - b.left);
  const at = order.findIndex((tab) => tab.index === current);
  const next = order[at + step];
  return at < 0 || !next ? null : next.index;
}
