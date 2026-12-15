/* ---------------------------------------------------------------------------
   « PASSER LE FIL » — the entry thread's geometry (ETHALA 1.5, Gate B).

   Pure functions, no DOM: the hook in `use-entry-thread.ts` measures the page
   and calls these. Proven in the P05 prototype
   (docs/design-studio/prototypes/p05-composition/entry/welcome.html).
   ------------------------------------------------------------------------ */

export type Pt = { x: number; y: number; /** Optional unit direction at this point. */ u?: { x: number; y: number } };

/** Points of the pictures, as fractions of each UNMIRRORED picture (the
    pictures never mirror in Arabic, so neither do these). */
export const THREAD_ANCHOR = {
  /** Her hand under the cat's chin (welcome-woman-dogs-cat). */
  hand: [0.466, 0.84],
  /** The hero picture's lowest visible line (the master is cropped tight). */
  heroFoot: 0.985,
  /** The bowl between the dog and the cat, just inside its lower rim (journeys/owner). */
  bowl: [0.566, 0.83],
  /** The paws' lowest line in journeys/owner (alpha bbox 113–717 of 831). */
  ownerFoot: 0.863,
  /** The scoop in the sitter's hand, at its rim (journeys/sitter). */
  scoop: [0.255, 0.757],
  /** Clear ground above the bowls, before the arm (journeys/sitter). */
  scoopWay: [0.14, 0.6],
} as const;

const round = (n: number) => Math.round(n * 10) / 10;
const P = (p: Pt) => `${round(p.x)} ${round(p.y)}`;

/** One smooth line through the points, as cubic Béziers. A point may carry its
    own direction (`u`, scaled by the chord): the loop does, so it joins the
    rest of the thread without a corner. The others take Catmull-Rom's. */
export type Seg = [Pt, Pt, Pt, Pt];

/** The same line as `smoothPath`, as its cubic segments [start, c1, c2, end]. */
export function smoothSegments(pts: Pt[]): Seg[] {
  const dirAt = (i: number, chord: number) => {
    const p = pts[i];
    if (p.u) return { x: p.u.x * chord, y: p.u.y * chord };
    const a = pts[i - 1] ?? p;
    const b = pts[i + 1] ?? p;
    return { x: (b.x - a.x) / 2, y: (b.y - a.y) / 2 };
  };
  const segs: Seg[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const chord = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const m1 = dirAt(i, chord);
    const m2 = dirAt(i + 1, chord);
    segs.push([p1, { x: p1.x + m1.x / 3, y: p1.y + m1.y / 3 }, { x: p2.x - m2.x / 3, y: p2.y - m2.y / 3 }, p2]);
  }
  return segs;
}

export function smoothPath(pts: Pt[]): string {
  let d = `M ${P(pts[0])}`;
  for (const [, c1, c2, p2] of smoothSegments(pts)) d += ` C ${P(c1)} ${P(c2)} ${P(p2)}`;
  return d;
}

/** The path sampled once from its own Béziers (no DOM): its length, and where
    a point or a height lies along it, as fractions of that length. Replaces
    hundreds of `getPointAtLength` calls per rebuild (ETHALA 1.5 Phase 12). */
export function samplePath(segs: Seg[], per = 32) {
  const xs: number[] = [];
  const ys: number[] = [];
  const at: number[] = [];
  let total = 0;
  segs.forEach(([a, b, c, d], si) => {
    for (let k = si === 0 ? 0 : 1; k <= per; k++) {
      const t = k / per;
      const u = 1 - t;
      const x = u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x;
      const y = u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y;
      if (xs.length) total += Math.hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]);
      xs.push(x);
      ys.push(y);
      at.push(total);
    }
  });
  const frac = (i: number) => (total > 0 ? at[i] / total : 0);
  return {
    total,
    /** The fraction of the sample closest to `p`, at or after `from`. */
    near(p: { x: number; y: number }, from: number) {
      let best = from;
      let bd = Infinity;
      for (let i = 0; i < xs.length; i++) {
        if (frac(i) < from) continue;
        const d = Math.hypot(xs[i] - p.x, ys[i] - p.y);
        if (d < bd) {
          bd = d;
          best = frac(i);
        }
      }
      return best;
    },
    /** The first fraction at which the path has come down to `y`. */
    downTo(y: number) {
      for (let i = 0; i < ys.length; i++) if (ys[i] >= y) return frac(i);
      return 1;
    },
  };
}

/** The thread's one loop: a prolate cycloid travelling down with a single
    turn, sampled with its exact directions. `dir` is -1 in Arabic. */
export function loopPoints(cx: number, top: number, dir: 1 | -1): Pt[] {
  const a = 16;
  const b = 34;
  const out: Pt[] = [];
  for (let k = 0; k <= 16; k++) {
    const t = (k * Math.PI) / 8;
    const dx = dir * b * Math.cos(t);
    const dy = a + b * Math.sin(t);
    const n = Math.hypot(dx, dy);
    out.push({ x: cx + dir * b * Math.sin(t), y: top + a * t - b * Math.cos(t) + b, u: { x: dx / n, y: dy / n } });
  }
  return out;
}

/** How long a section draws: 1.5 s for the whole thread, never under 420 ms
    nor over 1.1 s, from where it stands to where it goes. */
export function drawMs(from: number, to: number): number {
  return Math.max(420, Math.min(1100, 1500 * (to - from)));
}

/** The thread's easing (also `ease-draw` in tailwind.config.ts). */
export const DRAW_EASING = "cubic-bezier(0.65, 0, 0.35, 1)";
/** The load fall: a short arrival, decelerating (ETHALA 1.5 motion review). */
export const FALL_EASING = "cubic-bezier(0.23, 1, 0.32, 1)";
