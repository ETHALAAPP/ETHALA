import { sleepBefore } from "@/lib/flight";
import { motionReduced } from "@/lib/motion";

/* ---------------------------------------------------------------------------
   THE WHEEL STACK — the one scrolling engine of every stacked card carousel
   (the pet-sitter cards, the animal cards, and any stack built after them).
   Registered as a global interaction pattern in `ETHALA UI UX STUFF.md`.

   Inspired by the iOS wheel picker. Position is a float card index `pos`
   (0 = first card in front); the stack that draws the cards turns `pos` into
   transforms, this engine only decides how `pos` moves:

     drag (finger, mouse)  1:1 — the card under the pointer stays under it
                           (through the stack's own spacing curve, `shown`);
                           past the first or the last card it resists
     small flick           exactly one card along, magnetic, no bounce
     hard throw            momentum projected to a resting card several
                           cards away, then a landing that keeps the release
                           speed and stops on it in a finite time — never
                           past it, no bounce, no long tail
     fling past an end     the stack runs into the rubber band and springs
                           back, critically damped
     mouse wheel           one notch = one card (notches add up)
     trackpad              like a mouse drag: 1:1 while the fingers move,
                           released as they lift (Chrome's zero-delta event),
                           with the gesture's speed; the system's inertia
                           that follows is ignored
     keyboard ↑ ↓          one card

   Every movement is interruptible: a press during momentum catches the stack
   where it is (and that press never becomes a click); a new wheel notch
   retargets from the current position and speed. Nothing loops: the first
   and the last card are ends.

   Drawing. Under a finger the stack is drawn once per frame. Once it is let
   go, nothing is left to find out: the rest of the movement is plotted at once
   (`plotCourse`) and handed over (`fly`) to be played as an animation of its
   own, which the browser's compositor keeps at the screen's full rate — 120 Hz
   where there is one, even where a script is only given 60 — and which a busy
   page cannot make stutter. The engine keeps the clock: at any moment it knows
   where the stack is, so catching it, or sending it elsewhere, starts from
   exactly what is on the screen. That is every release, the hardest throw
   included: its cards join it as they are made. Meanwhile it sleeps, but for the moments
   when one card passes over another (`momentsOf`).

   Reduced motion: no momentum, no tilt, no rubber band — every input lands
   directly on its card.
   ------------------------------------------------------------------------ */

export const WHEEL = {
  /** Momentum decay time constant, seconds (iOS's "normal" rate ≈ .998/ms). */
  tau: 0.4,
  /** The landing of a throw takes between these, seconds. */
  minGlide: 0.3,
  maxGlide: 1.2,
  /** The landing curve: pos = target − D·(1 − t/T)^landPower. It leaves at
      the release speed and arrives with neither speed nor deceleration. */
  landPower: 2.5,
  /** A pointer release faster than this (cards/s) is a throw that travels
      with its speed; slower, a flick moves exactly one card. */
  throwVelocity: 22,
  /** Below this (cards/s) a release is no flick: the nearest card. */
  flickVelocity: 1.2,
  /** Critically damped snap (rad/s): lands in about a third of a second. */
  snapOmega: 17,
  /** The pull back from beyond an end (rad/s). */
  edgeOmega: 19,
  /** The furthest a stack may be pulled past an end, in cards. */
  rubberReach: 0.55,
  rubberStiffness: 0.55,
  /** Cards per second: no fling is faster, and none enters an end faster. */
  maxVelocity: 40,
  maxEdgeVelocity: 14,
  /** A trackpad gesture has ended when no event came for this long, ms.
      Windows precision touchpads can pause ~100 ms between the fingers
      lifting and the system's inertia starting: shorter than this, the
      stack began landing, then was caught again by the inertia (a hitch). */
  trackpadIdle: 150,
  /** A pointer must travel this far, mostly vertically, to be a drag, px. */
  dragSlop: 6,
  /** The speed at which the motion cues (tilt, lift) are full, cards/s. */
  fullEnergy: 6,
} as const;

/** iOS rubber band: what shows of an overshoot `over` (cards). */
export function rubberBand(over: number, reach: number = WHEEL.rubberReach, c: number = WHEEL.rubberStiffness): number {
  const a = Math.abs(over);
  return Math.sign(over) * (1 - 1 / ((a * c) / reach + 1)) * reach;
}
/** The overshoot that shows as `shown` — the inverse of `rubberBand`. */
export function unrubber(shown: number, reach: number = WHEEL.rubberReach, c: number = WHEEL.rubberStiffness): number {
  const y = Math.min(Math.abs(shown), reach * 0.999);
  return (Math.sign(shown) * (y * reach)) / ((reach - y) * c);
}
/** Raw (finger) position → shown position, given the last index. */
export function display(raw: number, last: number): number {
  if (raw < 0) return rubberBand(raw);
  if (raw > last) return last + rubberBand(raw - last);
  return raw;
}
/** Shown position → raw (finger) position, to catch a stack mid-rubber. */
export function toRaw(shown: number, last: number): number {
  if (shown < 0) return unrubber(shown);
  if (shown > last) return last + unrubber(shown - last);
  return shown;
}

export type Release =
  | { mode: "spring"; target: number; omega: number }
  | { mode: "glide"; target: number; duration: number }
  | { mode: "decay" };

/**
 * The landing of a throw: from `from` to `target` in `duration` seconds,
 * leaving at speed landPower·D/duration and arriving at rest — a finite
 * curve, so there is no long exponential tail.
 */
export function landing(from: number, target: number, duration: number, t: number): { pos: number; velocity: number } {
  if (t >= duration) return { pos: target, velocity: 0 };
  const k = WHEEL.landPower, left = 1 - Math.max(0, t) / duration, distance = target - from;
  return { pos: target - distance * left ** k, velocity: (k * distance / duration) * left ** (k - 1) };
}

/**
 * Where a released stack goes, from its position and speed (cards/s). The
 * resting card is the momentum's projection rounded; the landing's duration
 * is chosen so it leaves at exactly the release speed.
 */
export function planRelease(pos: number, velocity: number, last: number): Release {
  if (pos < 0 || pos > last) return { mode: "spring", target: pos < 0 ? 0 : last, omega: WHEEL.edgeOmega };
  const projected = pos + velocity * WHEEL.tau;
  if (projected < -0.5 || projected > last + 0.5) return { mode: "decay" };
  let target = Math.max(0, Math.min(last, Math.round(projected)));
  for (let attempt = 0; attempt < 3; attempt++) {
    const distance = target - pos;
    if (Math.abs(velocity) < 0.3 || Math.abs(distance) < 0.002 || Math.sign(distance) !== Math.sign(velocity)) break;
    const duration = (WHEEL.landPower * distance) / velocity;
    if (duration > WHEEL.maxGlide) break;
    if (duration >= WHEEL.minGlide) return { mode: "glide", target, duration };
    /* Too fast for this card: the next one along, if there is one. */
    const further = target + Math.sign(velocity);
    if (further < 0 || further > last) break;
    target = further;
  }
  return { mode: "spring", target, omega: WHEEL.snapOmega };
}

/**
 * A pointer (finger, mouse) release: a small flick moves exactly one card in
 * its direction; a hard throw travels with its speed (`planRelease`).
 */
export function planDragRelease(pos: number, velocity: number, last: number): Release {
  if (pos < 0 || pos > last || Math.abs(velocity) >= WHEEL.throwVelocity) return planRelease(pos, velocity, last);
  const target = Math.abs(velocity) < WHEEL.flickVelocity ? Math.round(pos)
    : velocity > 0 ? Math.floor(pos) + 1 : Math.ceil(pos) - 1;
  return { mode: "spring", target: Math.max(0, Math.min(last, target)), omega: WHEEL.snapOmega };
}

/**
 * The speed a snap starts with: the release speed, but never more than the
 * critically damped spring can absorb without passing the card.
 */
export function snapVelocity(pos: number, target: number, velocity: number, omega: number): number {
  const distance = target - pos;
  if (Math.sign(velocity) !== Math.sign(distance)) return velocity;
  const most = omega * Math.abs(distance);
  return Math.abs(velocity) > most ? Math.sign(velocity) * most : velocity;
}

/**
 * 1:1 tracking. `shown(d, card)` is how far, in steps, the stack draws `card`
 * at distance d ∈ [0, 1] from the front (0 at the front). A position maps to
 * "finger steps" through it, card by card, away from `anchor` (the card the
 * pointer took): forward of it each stretch is measured on the card leaving
 * the front, backward of it on the card coming back to the front, so a
 * pointer travel of x steps moves the card it holds by exactly x steps, in
 * either direction, whatever that card's own drawing offset.
 */
type Shown = (d: number, card: number) => number;
function invert(f: (d: number) => number, want: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
export function toFinger(pos: number, shown?: Shown, anchor = 0): number {
  if (!shown) return pos;
  let finger = anchor;
  if (pos >= anchor) {
    let k = anchor;
    for (; k + 1 <= pos; k++) finger += shown(1, k);
    return finger + shown(pos - k, k);
  }
  let k = anchor;
  for (; k - 1 >= pos; k--) finger -= shown(1, k);
  return finger - shown(k - pos, k);
}
export function fromFinger(finger: number, shown?: Shown, anchor = 0): number {
  if (!shown) return finger;
  let left = finger - anchor, k = anchor;
  if (left >= 0) {
    for (let guard = 0; guard < 1e4 && left > shown(1, k); guard++) left -= shown(1, k++);
    const card = k, end = shown(1, card);
    return left >= end ? card + 1 : card + invert((d) => shown(d, card), left);
  }
  left = -left;
  for (let guard = 0; guard < 1e4 && left > shown(1, k); guard++) left -= shown(1, k--);
  const card = k, end = shown(1, card);
  return left >= end ? card - 1 : card - invert((d) => shown(d, card), left);
}

/**
 * Mouse wheel or trackpad? A wheel steps by lines or pages, or by whole
 * notches (±120 legacy units, ≥ 50 px); a trackpad sends a dense stream of
 * small, often fractional, deltas. One small delta makes the whole burst a
 * trackpad gesture, so a trackpad's occasional large delta is never a notch.
 */
export function createWheelClassifier() {
  let lastAt = -Infinity;
  let burstIsTrackpad = false;
  return (e: Pick<WheelEvent, "deltaMode" | "deltaY" | "timeStamp"> & { wheelDeltaY?: number }): "notch" | "trackpad" => {
    const gap = e.timeStamp - lastAt;
    lastAt = e.timeStamp;
    if (gap > 160) burstIsTrackpad = false;
    if (e.deltaMode !== 0) return "notch";
    /* A notch is large from its first event. Not necessarily whole, nor a
       multiple of 120: page zoom and display scaling divide both (100 px at
       131 % arrives as 76.19, its legacy delta as 91). A trackpad burst starts
       small, and that first small delta marks the whole burst. */
    const legacy = e.wheelDeltaY;
    /* A precision touchpad reports its legacy delta equal to its delta
       (-120 for 120 px); a wheel's legacy notch is larger than its pixels
       (120 for 100 px, more with display scaling). Measured on Windows. */
    const sameAsLegacy = typeof legacy === "number" && legacy !== 0 &&
      Math.abs(Math.abs(legacy) - Math.abs(e.deltaY)) <= Math.max(1, Math.abs(e.deltaY) * 0.02);
    const notchLike = Math.abs(e.deltaY) >= 50 && !sameAsLegacy &&
      (typeof legacy !== "number" || legacy === 0 || Math.abs(legacy) >= 50);
    if (!notchLike) burstIsTrackpad = true;
    return notchLike && !burstIsTrackpad ? "notch" : "trackpad";
  };
}

/** The rest of a movement, known in advance: a sample every `dt` seconds. */
export type Course = { dt: number; pos: number[]; energy: number[] };

/** One step of the motion cues' energy towards what the speed asks for. */
const easeEnergy = (energy: number, wanted: number, dt: number) => energy + (wanted - energy) * Math.min(1, dt * 12);
const energyOf = (speed: number) => Math.min(1, Math.abs(speed) / WHEEL.fullEnergy);
const landed = (pos: number, target: number, velocity: number) => Math.abs(target - pos) < 0.001 && Math.abs(velocity) < 0.01;
/** Under this, the cues draw the stationary stack. */
const STILL = 0.004;

/**
 * Plots a spring or a landing to its end, with the arithmetic the engine
 * itself uses frame by frame. The last sample is the card, at rest.
 */
export function plotCourse(
  from: { pos: number; velocity: number; energy: number },
  plan: { mode: "spring"; target: number; omega: number } | { mode: "glide"; target: number; from: number; elapsed: number; duration: number }
    /* Flung past the end `target`: carried to it, then pulled back. */
    | { mode: "decay"; target: number },
  dt = 1 / 120,
): Course {
  const course: Course = { dt, pos: [from.pos], energy: [from.energy] };
  let { pos, velocity, energy } = from;
  const { target } = plan;
  let pull = plan.mode === "spring" ? plan.omega : 0;
  for (let t = dt; t < 4; t += dt) {
    if (plan.mode === "glide") {
      ({ pos, velocity } = landing(plan.from, target, plan.duration, plan.elapsed + t));
    } else {
      for (let half = 0; half < 2; half++) {
        velocity += (pull ? -pull * pull * (pos - target) - 2 * pull * velocity : -velocity / WHEEL.tau) * (dt / 2);
        pos += velocity * (dt / 2);
        if (!pull && (pos - target) * velocity > 0) {
          pull = WHEEL.edgeOmega;
          velocity = atEdge(velocity);
        }
      }
    }
    energy = easeEnergy(energy, energyOf(velocity), dt);
    if (landed(pos, target, velocity)) {
      pos = target;
      velocity = 0;
      if (energy < STILL) break;
    }
    course.pos.push(pos);
    course.energy.push(energy);
  }
  course.pos.push(target);
  course.energy.push(0);
  return course;
}

/** No fling enters an end faster than this. */
const atEdge = (velocity: number) => Math.max(-WHEEL.maxEdgeVelocity, Math.min(WHEEL.maxEdgeVelocity, velocity));

/** Seconds a course takes. */
export const courseTime = (course: Course) => (course.pos.length - 1) * course.dt;

/** Where a course is, and how fast it goes, `t` seconds after it began. */
export function courseAt({ dt, pos, energy }: Course, t: number): { pos: number; velocity: number; energy: number } {
  const last = pos.length - 1;
  const at = Math.max(0, Math.min(last, t / dt));
  if (at >= last) return { pos: pos[last], velocity: 0, energy: energy[last] };
  const i = Math.floor(at), share = at - i;
  return {
    pos: pos[i] + (pos[i + 1] - pos[i]) * share,
    velocity: (pos[i + 1] - pos[i]) / dt,
    energy: energy[i] + (energy[i + 1] - energy[i]) * share,
  };
}

/**
 * The moments of a course (seconds, in order) at which the order of the cards
 * changes: the stack is halfway between two of them, or exactly on one. All
 * the rest of it is played without the page.
 */
export function momentsOf({ dt, pos }: Course): number[] {
  const moments: number[] = [];
  for (let i = 1; i < pos.length; i++) {
    const a = pos[i - 1] * 2, b = pos[i] * 2;
    if (a === b) continue;
    const way = Math.sign(b - a);
    /* The first half-card after `a`, in its direction, up to `b` itself. */
    for (let half = way > 0 ? Math.floor(a) + 1 : Math.ceil(a) - 1; way * (b - half) >= 0; half += way) {
      moments.push((i - 1 + (half - a) / (b - a)) * dt);
    }
  }
  return moments;
}

/** A course being played: its own clock (seconds), and how to take it down. */
export type Flight = { elapsed: () => number; stop: () => void };
type Mode = "idle" | "drag" | "track" | "decay" | "glide" | "spring";

export type WheelStackOptions = {
  node: HTMLElement;
  /** Number of cards. */
  count: number;
  /** Pixels of pointer travel per card. */
  step: () => number;
  /** How far the stack draws `card` at distance d ∈ [0, 1] from the front,
      in steps (0 at the front): pointer travel goes through it, so the card
      under the pointer follows it 1:1. Linear when absent. */
  shown?: (d: number, card: number) => number;
  start: number;
  /** Draw the stack at `pos` (float). `energy` ∈ [0, 1] is how much the stack
      is moving: 0 at rest, where the drawing must be the stationary stack.
      `held`: under a finger, with nothing decided yet. */
  render: (pos: number, energy: number, held: boolean) => void;
  /** Play a whole course, begun at `start` (ms, the document's timeline).
      Null: not this one, it is drawn frame by frame. */
  fly?: (course: Course, start: number) => Flight | null;
  /** The stack is passing `pos` in a course being played: what no animation
      carries (which card lies on which). Called around the moments that
      changes (`momentsOf`), not at every frame. */
  follow?: (pos: number) => void;
  /** A destination card was chosen (by a release, a notch, a key, `goTo`). */
  onTarget?: (index: number) => void;
  /** The stack came to rest on `index`. */
  onSettle?: (index: number, focus: boolean) => void;
};

export function attachWheelStack(o: WheelStackOptions) {
  const { node, count: n } = o;
  const last = n - 1;
  const clampIndex = (i: number) => Math.max(0, Math.min(last, i));
  let pos = clampIndex(o.start), velocity = 0, energy = 0;
  let mode: Mode = "idle";
  let target = pos, glide = { from: 0, at: 0, duration: 0 }, omega: number = WHEEL.snapOmega;
  let focusOnSettle = false;
  /* The next frame asked for; or, asleep, the timer that will ask for it. */
  let frame = 0, nap = 0, then = 0;
  /* Pointer and trackpad tracking: the raw (unresisted) position, and recent
     samples to read the speed at release. */
  let raw = pos;
  let samples: { t: number; raw: number }[] = [];
  /* `origin`: where the drag took the stack, in finger steps (1:1). */
  let drag: { id: number; x: number; y: number; origin: number; moved: boolean } | null = null;
  /* The card the pointer or the trackpad took: 1:1 tracking is measured
     away from it (see `toFinger`). */
  let anchor = 0;
  let suppressClick = false;
  let idleTimer = 0;
  let reducedAcc = 0;
  /* A trackpad is handled like a mouse drag: 1:1 while the fingers move;
     when they lift — Chrome sends one event with no delta at that moment —
     the stack is released with the gesture's speed exactly as a pointer
     release (one card for a flick, momentum for a throw), and the inertia
     the system then sends is ignored. `inertia` follows it: its direction
     and a ceiling that decays slowly — inertia never grows, so a delta
     clearly larger, or the other way, is new fingers on the pad. */
  let lastPadSize = 0;
  const pad = { direction: 0 };
  let inertia: { direction: number; ceiling: number } | null = null;
  const letGo = (at: number) => {
    clearTimeout(idleTimer);
    release(sampledVelocity(at), true);
  };
  const classify = createWheelClassifier();

  const sample = (t: number) => {
    samples.push({ t, raw });
    while (samples.length > 2 && t - samples[0].t > 100) samples.shift();
  };
  const sampledVelocity = (now: number) => {
    if (samples.length < 2) return 0;
    const a = samples[0], b = samples[samples.length - 1];
    if (now - b.t > 60 || b.t - a.t < 8) return 0;
    const v = ((b.raw - a.raw) / (b.t - a.t)) * 1000;
    return Math.max(-WHEEL.maxVelocity, Math.min(WHEEL.maxVelocity, v));
  };

  const draw = () => o.render(pos, energy, mode === "drag" || mode === "track");

  /* The course being played, if one is. */
  let flight: { course: Course; run: Flight; start: number; moments: number[] } | null = null;
  /** Take the movement back, where it is on the screen. */
  const land = () => {
    if (!flight) return;
    const { course, run, start } = flight, t = run.elapsed();
    flight = null;
    ({ pos, velocity, energy } = courseAt(course, t));
    if (mode === "decay" && (pos < 0 || pos > last)) mode = "spring";
    draw();
    run.stop();
    if (nap) {
      wake();
      then = start + t * 1000;
    }
  };
  const wake = () => {
    clearTimeout(nap);
    nap = 0;
    frame = requestAnimationFrame(tick);
  };
  /** Hand the rest of the movement over, when there is nothing left to decide. */
  const launch = () => {
    if (flight || !o.fly || (mode !== "spring" && mode !== "glide" && mode !== "decay")) return;
    const course = plotCourse({ pos, velocity, energy }, mode === "spring" ? { mode, target, omega }
      : mode === "decay" ? { mode, target }
      : { mode, target, from: glide.from, elapsed: (then - glide.at) / 1000, duration: glide.duration });
    const run = o.fly(course, then);
    if (run) flight = { course, run, start: then, moments: momentsOf(course) };
  };
  const setMoving = (on: boolean) => {
    if (on) node.dataset.moving = "";
    else delete node.dataset.moving;
  };

  const settle = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    const index = clampIndex(Math.round(pos));
    pos = raw = target = index;
    velocity = energy = 0;
    mode = "idle";
    draw();
    flight?.run.stop();
    flight = null;
    setMoving(false);
    o.onSettle?.(index, focusOnSettle);
    focusOnSettle = false;
  };

  const tick = (now: number) => {
    if (flight) {
      then = now;
      const t = flight.run.elapsed();
      const { course, moments } = flight, end = courseTime(course);
      ({ pos, velocity, energy } = courseAt(course, t));
      if (t >= end) return settle();
      o.follow?.(pos);
      const idle = sleepBefore(((moments.find((at) => at >= t) ?? end) - t) * 1000);
      frame = 0;
      if (idle) nap = window.setTimeout(wake, idle);
      else wake();
      return;
    }
    let left = Math.max(0, Math.min(64, now - then)) / 1000;
    then = now;
    const dtFrame = left;
    while (left > 0) {
      const dt = Math.min(left, 1 / 240);
      left -= dt;
      if (mode === "decay") {
        velocity -= (velocity / WHEEL.tau) * dt;
        pos += velocity * dt;
        if (pos < 0 || pos > last) {
          /* Into the rubber band: the end pulls the stack back. */
          velocity = atEdge(velocity);
          mode = "spring";
        }
      } else if (mode === "glide") {
        ({ pos, velocity } = landing(glide.from, target, glide.duration, (now - glide.at) / 1000));
        break; // closed form: one evaluation per frame
      } else if (mode === "spring") {
        velocity += (-omega * omega * (pos - target) - 2 * omega * velocity) * dt;
        pos += velocity * dt;
      } else break;
    }
    const tracking = mode === "drag" || mode === "track";
    const speed = tracking ? Math.abs(sampledVelocity(now)) : Math.abs(velocity);
    const floor = mode === "drag" && drag?.moved ? 0.25 : 0;
    energy = easeEnergy(energy, Math.max(energyOf(speed), floor), dtFrame);
    if (!tracking && mode !== "decay" && landed(pos, target, velocity)) {
      pos = target;
      velocity = 0;
      if (energy < STILL) return settle();
    }
    draw();
    launch();
    frame = requestAnimationFrame(tick);
  };
  const run = () => {
    setMoving(true);
    if (frame || nap) return;
    then = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const startPlan = (plan: Release, now = performance.now()) => {
    if (plan.mode === "decay") {
      mode = "decay";
      target = velocity < 0 ? 0 : last;
      omega = WHEEL.edgeOmega;
      o.onTarget?.(target);
    } else if (plan.mode === "glide") {
      mode = "glide";
      target = plan.target;
      glide = { from: pos, at: now, duration: plan.duration };
      o.onTarget?.(target);
    } else {
      mode = "spring";
      target = plan.target;
      omega = plan.omega;
      /* Magnetic, never past the card: the release speed is kept, up to
         what the spring absorbs without overshooting. */
      if (pos >= 0 && pos <= last) velocity = snapVelocity(pos, target, velocity, omega);
      o.onTarget?.(target);
    }
  };

  const release = (v: number, pointer = false) => {
    velocity = v;
    if (motionReduced()) {
      target = clampIndex(Math.round(pos));
      o.onTarget?.(target);
      return settle();
    }
    startPlan((pointer ? planDragRelease : planRelease)(pos, velocity, last));
    run();
    launch();
  };

  /** Bring card `index` to the front (selection, map, a press behind). */
  const goTo = (index: number, { focus = false } = {}) => {
    land();
    target = clampIndex(index);
    focusOnSettle = focus;
    o.onTarget?.(target);
    if (motionReduced() || n < 2) {
      pos = target;
      return settle();
    }
    if (mode === "drag" || mode === "track") samples = [];
    mode = "spring";
    omega = WHEEL.snapOmega;
    run();
    launch();
  };

  /* One card along, from where the stack is headed (notches add up). */
  const stepBy = (direction: number) => {
    land();
    const base = mode === "spring" || mode === "glide" ? target : Math.round(pos);
    const next = clampIndex(base + direction);
    if (next === base && (motionReduced() || mode === "idle" || Math.abs(pos - base) < 0.05)) {
      /* At an end: a small elastic nudge says there is nothing further. */
      if (motionReduced()) return;
      velocity += direction * 3;
      target = next;
      mode = "spring";
      omega = WHEEL.edgeOmega;
      run();
      return launch();
    }
    goTo(next);
  };

  /* ------------------------------------------------------------- input */
  const wheel = (e: WheelEvent) => {
    if (n < 2 || e.ctrlKey || e.shiftKey) return;
    /* The fingers lifted (a zero event): let go, and ignore what follows. */
    if (e.deltaY === 0 && e.deltaX === 0) {
      if (mode === "track" && !motionReduced()) {
        inertia = { direction: pad.direction, ceiling: lastPadSize };
        letGo(e.timeStamp);
      }
      return;
    }
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    if (drag?.moved) return;
    const kind = classify(e as WheelEvent & { wheelDeltaY?: number });
    if (kind === "notch") {
      clearTimeout(idleTimer);
      if (mode === "track") mode = "spring";
      /* A fast spin can deliver two notches in one event (legacy ±240):
         each notch is one card. */
      const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
      const notches = typeof legacy === "number" && legacy !== 0 && legacy % 120 === 0
        ? Math.min(3, Math.abs(legacy) / 120) : 1;
      for (let i = 0; i < notches; i++) stepBy(Math.sign(e.deltaY));
      return;
    }
    const dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1);
    if (inertia) {
      const size = Math.abs(dy);
      if (Math.sign(dy) === inertia.direction && size <= inertia.ceiling * 1.15 + 3) {
        inertia.ceiling = Math.max(size, inertia.ceiling * 0.85);
        e.preventDefault();
        return;
      }
      inertia = null;
    }
    if (motionReduced()) {
      reducedAcc += dy;
      const step = o.step();
      if (Math.abs(reducedAcc) >= step) {
        const direction = Math.sign(reducedAcc);
        reducedAcc = 0;
        stepBy(direction);
      }
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => { reducedAcc = 0; }, WHEEL.trackpadIdle * 2);
      return;
    }
    if (mode !== "track") {
      /* Catch whatever was moving, where it is. */
      land();
      raw = toRaw(pos, last);
      samples = [];
      mode = "track";
      velocity = 0;
      anchor = Math.round(raw);
    }
    lastPadSize = Math.abs(dy);
    pad.direction = Math.sign(dy);
    raw = fromFinger(toFinger(raw, o.shown, anchor) + dy / o.step(), o.shown, anchor);
    /* Never further than the rubber band allows, however long the system's
       inertia keeps pushing. */
    raw = Math.max(-WHEEL.rubberReach * 6, Math.min(last + WHEEL.rubberReach * 6, raw));
    pos = display(raw, last);
    sample(e.timeStamp);
    run();
    clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      if (mode !== "track") return;
      /* The gesture's speed as it ended — read at its last event, not now:
         by now (`trackpadIdle` later) a reading is always stale, so every
         gesture landed with no speed and a stack left just short of halfway
         snapped back against the movement. Landed like a finger's release:
         a clear movement goes on to the next card in its direction. */
      const lastAt = samples.length ? samples[samples.length - 1].t : performance.now();
      letGo(lastAt);
    }, WHEEL.trackpadIdle);
  };

  const down = (e: PointerEvent) => {
    if (n < 2 || e.button !== 0 || !e.isPrimary) return;
    suppressClick = false;
    /* A press on a moving stack catches it; that press is not a click. */
    if (mode !== "idle" && mode !== "drag") {
      clearTimeout(idleTimer);
      land();
      suppressClick = Math.abs(velocity) > 0.3 || mode === "decay" || mode === "track";
      mode = "drag";
      velocity = 0;
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, origin: toRaw(pos, last), moved: false };
  };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.pointerType === "mouse" && !e.buttons && !drag.moved) {
      drag = null;
      if (mode === "drag") release(0);
      return;
    }
    const dy = drag.y - e.clientY;
    if (!drag.moved) {
      if (Math.abs(dy) < WHEEL.dragSlop || Math.abs(dy) <= Math.abs(e.clientX - drag.x)) return;
      drag.moved = true;
      /* Start from here, so the stack never jumps by the slop. */
      drag.y = e.clientY;
      anchor = Math.round(toRaw(pos, last));
      drag.origin = toFinger(toRaw(pos, last), o.shown, anchor);
      node.dataset.dragging = "";
      mode = "drag";
      velocity = 0;
      samples = [];
      run();
      try {
        node.setPointerCapture(e.pointerId);
      } catch {
        /* A pointer that is already gone cannot be captured: track it anyway. */
      }
    }
    raw = fromFinger(drag.origin + (drag.y - e.clientY) / o.step(), o.shown, anchor);
    pos = display(raw, last);
    sample(e.timeStamp);
  };
  const up = (e: PointerEvent) => {
    // Touch implicitly captures the original child before the list takes over.
    if (e.type === "lostpointercapture" && e.target !== node) return;
    if (!drag || e.pointerId !== drag.id) return;
    const gesture = drag;
    drag = null;
    delete node.dataset.dragging;
    if (!gesture.moved) {
      /* A caught stack that was not dragged lands on the nearest card. */
      if (mode === "drag") release(0);
      return;
    }
    suppressClick = true;
    if (motionReduced()) {
      /* No momentum: a clear pull of 28 px still moves one card. */
      /* `origin` is in finger steps (1:1 tracking). */
      const travel = toFinger(raw, o.shown, anchor) - gesture.origin;
      const index = Math.abs(travel) < 0.5 && Math.abs(travel * o.step()) >= 28
        ? Math.round(fromFinger(gesture.origin, o.shown, anchor)) + Math.sign(travel) : Math.round(pos);
      pos = clampIndex(index);
      return release(0);
    }
    release(e.type === "pointerup" ? sampledVelocity(e.timeStamp) : 0, true);
  };
  const click = (e: MouseEvent) => {
    if (suppressClick && e.detail) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressClick = false;
    }
  };
  const key = (e: KeyboardEvent) => {
    if (n < 2 || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    if (!e.repeat && !drag?.moved) stepBy(e.key === "ArrowDown" ? 1 : -1);
  };

  const controller = new AbortController();
  const { signal } = controller;
  node.addEventListener("wheel", wheel, { passive: false, signal });
  node.addEventListener("pointerdown", down, { signal });
  node.addEventListener("pointermove", move, { signal });
  node.addEventListener("pointerup", up, { signal });
  node.addEventListener("pointercancel", up, { signal });
  node.addEventListener("lostpointercapture", up, { signal });
  node.addEventListener("click", click, { capture: true, signal });
  node.addEventListener("dragstart", (e) => e.preventDefault(), { signal });
  node.addEventListener("keydown", key, { signal });

  return {
    goTo,
    /** Redraw at the current position (after a resize). */
    redraw: () => {
      land();
      draw();
      if (frame) launch();
    },
    destroy() {
      controller.abort();
      cancelAnimationFrame(frame);
      clearTimeout(nap);
      clearTimeout(idleTimer);
      flight?.run.stop();
      flight = null;
      delete node.dataset.moving;
      delete node.dataset.dragging;
    },
  };
}
