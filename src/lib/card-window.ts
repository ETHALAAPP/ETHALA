/* ---------------------------------------------------------------------------
   WHICH CARDS OF A STACK EXIST.

   Three to five cards show, and one movement brings the next ones in. A card
   further than that is a number and nothing else: it is counted, it can be
   reached, and it is made when the stack comes near it. What a stack costs is
   what it shows, with eight cards or with five hundred.

   Every card made costs the page a few milliseconds, so they come one at a
   time, ahead of need (of two as near, the one further along); only a card
   about to be seen is never waited for.
   ------------------------------------------------------------------------ */

/** Cards made on each side of the front one. A finger carries the stack one
    card and its release another, with two layers showing beyond and one
    waiting: four, for a whole swipe to find every card it needs. */
export const NEAR = 4;

export type Ask = {
  /** Cards in the collection. */
  n: number;
  /** Where the stack is, and where it is going (positions, not only whole). */
  centres: readonly number[];
  /** First and last card in sight, which come at once. */
  must: readonly [number, number] | null;
  /** Thrown: from where it is to the last place it passes, in that order. Its
      cards come first, the next one first. */
  route?: readonly [number, number];
  /** Cards that stay whatever happens. */
  keep: readonly number[];
  /** Let go of the cards that are near nothing any more. */
  trim: boolean;
};

/**
 * The cards to have next, in the collection's order, given those there are —
 * or null when they are the right ones. Asked again until it says so, it ends
 * on the cards near each centre and those that stay.
 */
export function nextCards(cards: readonly number[], { n, centres, must, route, keep, trim }: Ask): number[] | null {
  const wanted = new Set<number>(keep);
  const add = (from: number, to: number) => {
    for (let i = Math.max(0, Math.ceil(from)); i <= Math.min(n - 1, Math.floor(to)); i++) wanted.add(i);
  };
  for (const centre of centres) add(centre - NEAR, centre + NEAR);
  /* Few enough to be all near one another: all there. */
  if (n <= 2 * NEAR + 1) add(0, n - 1);
  if (must) add(must[0], must[1]);
  if (route) add(Math.min(...route), Math.max(...route));

  const there = new Set(cards);
  const missing = [...wanted].filter((i) => !there.has(i));
  const inSight = must ? missing.filter((i) => i >= must[0] && i <= must[1]) : [];
  const away = (i: number) => {
    const along = route ? (i - route[0]) * Math.sign(route[1] - route[0]) : -1;
    return route && along >= 0 && along <= Math.abs(route[1] - route[0])
      ? along - n
      : Math.min(...centres.map((centre) => Math.abs(i - centre)));
  };
  const come = inSight.length ? inSight : missing.sort((a, b) => away(a) - away(b) || b - a).slice(0, 1);
  const stay = trim ? cards.filter((i) => wanted.has(i)) : cards;
  if (!come.length && stay.length === cards.length) return null;
  return [...stay, ...come].sort((a, b) => a - b);
}

/** The `count` heaviest, the first of two as heavy: the cards most likely to
    be the tallest, which says how a whole stack is laid out. */
export function heaviest(weights: readonly number[], count: number): number[] {
  return weights.map((_, i) => i).sort((a, b) => weights[b] - weights[a] || a - b).slice(0, count);
}
