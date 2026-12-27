/* What the measures say, free of the DOM so it is tested. Times in ms. */

export type Gesture = {
  /** The kind of screen, without anybody's id. */
  screen: string;
  /** What was under the finger. */
  surface: string;
  /** From the touch to the lift. */
  held: number;
  /** How far the finger went (px), and how often it turned back. */
  travel: number;
  turns: number;
  moves: number;
  /** Between two frames of the page: under the finger, and after it. */
  under: number[];
  after: number[];
  /** From the finger's move to the page hearing of it. */
  heard: number[];
  /** From the finger's move to the next frame that can show it. */
  answered: number[];
};

export type Summary = {
  frames: number;
  perSecond: number;
  p50: number;
  p95: number;
  worst: number;
  /** Frames the screen's own rhythm had room for, and the page did not draw. */
  missed: number;
  missedShare: number;
  /** Over 50 ms: seen as a stop. */
  stalls: number;
};

const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
export const at = (values: readonly number[], share: number): number =>
  values.length ? sorted(values)[Math.min(values.length - 1, Math.floor(values.length * share))] : 0;
const round = (value: number) => Math.round(value * 10) / 10;

/** The screen's rhythm, from frames drawn with nothing to do. */
export const rhythmOf = (rest: readonly number[]): number => round(at(rest, 0.5)) || 16.7;

export function summarise(frames: readonly number[], rhythm: number): Summary {
  const total = frames.reduce((sum, f) => sum + f, 0);
  const missed = frames.reduce((sum, f) => sum + Math.max(0, Math.round(f / rhythm) - 1), 0);
  return {
    frames: frames.length,
    perSecond: total ? Math.round((frames.length * 1000) / total) : 0,
    p50: round(at(frames, 0.5)),
    p95: round(at(frames, 0.95)),
    worst: round(at(frames, 1)),
    missed,
    missedShare: frames.length + missed ? round((100 * missed) / (frames.length + missed)) : 0,
    stalls: frames.filter((f) => f > 50).length,
  };
}

/** Every gesture on the same surface, together. */
export function bySurface(gestures: readonly Gesture[], rhythm: number) {
  const names = [...new Set(gestures.map((g) => g.surface))];
  return Object.fromEntries(names.map((name) => {
    const own = gestures.filter((g) => g.surface === name);
    const heard = own.flatMap((g) => g.heard), answered = own.flatMap((g) => g.answered);
    return [name, {
      gestures: own.length,
      underTheFinger: summarise(own.flatMap((g) => g.under), rhythm),
      afterIt: summarise(own.flatMap((g) => g.after), rhythm),
      moveHeard: { p50: round(at(heard, 0.5)), p95: round(at(heard, 0.95)) },
      moveAnswered: { p50: round(at(answered, 0.5)), p95: round(at(answered, 0.95)) },
    }];
  }));
}

/** An address says which screen, never whose. */
export const screenOf = (pathname: string, search = ""): string => {
  const view = /[?&](view|tab|panel)=([a-z]+)/.exec(search);
  return pathname.replace(/\/(sitters|request|requests|posts|messages\/to|messages|pets)\/[^/]+/g, "/$1/:id") + (view ? `?${view[1]}=${view[2]}` : "");
};
