/* ---------------------------------------------------------------------------
   ADAPTIVE PERFORMANCE (rule 13) — how much the device can draw.

   Two tiers, and one question asked everywhere: `performanceTier()`. « low »
   drops what is only an effect — blurs, the magnetic button, large soft
   shadows, the grain of the ground — and keeps every movement that explains
   something. `html[data-performance="low"]` says the same to the style sheet.

   The device is judged first by what it says of itself (memory, cores, data
   saver), then by what it does: `watchFrames` measures real frames during the
   first transitions, against the screen's OWN rhythm — 60, 90, 120 or 144 Hz —
   and steps down if it cannot keep up. It never steps back up in a visit: an
   interface that changes its mind is worse than a plain one.
   ------------------------------------------------------------------------ */

export type PerformanceTier = "full" | "low";
type Hints = { deviceMemory?: number; hardwareConcurrency?: number; connection?: { saveData?: boolean } };

/** From what the device declares. Unknown is not weak: Safari says nothing. */
export function declaredTier({ deviceMemory, hardwareConcurrency, connection }: Hints): PerformanceTier {
  if (connection?.saveData) return "low";
  if (deviceMemory !== undefined && deviceMemory <= 2) return "low";
  if (hardwareConcurrency !== undefined && hardwareConcurrency <= 2 && (deviceMemory ?? 4) <= 4) return "low";
  return "full";
}

/** A frame longer than this is a clock put to sleep — a page behind another, a
    screen saving power — or one long task, not a device that draws slowly. */
const ASLEEP = 90;
/** 30 a second, kept exactly, is a clock held back (an iPhone in Low Power
    Mode), not frames missed: what the compositor plays is as smooth as ever. */
const HELD = 1000 / 30;

/** As quick as 60 a second, with the margin of a clock: never late, however
    fast the screen can go. One that changes its rhythm (120 and 60 in turns)
    does so to save power, not for want of it. */
const IN_TIME = 20;

/** From real frame times (ms): the quicker ones give the screen's rhythm, and
    a device that misses more than one frame in four cannot hold it. */
export function measuredTier(times: readonly number[]): PerformanceTier {
  const frames = times.filter((f) => f < ASLEEP);
  if (frames.length < 20) return "full";
  const rhythm = [...frames].sort((a, b) => a - b)[Math.floor(frames.length / 4)];
  const missed = frames.filter((f) => f > Math.max(rhythm * 1.8, IN_TIME)).length;
  if (Math.abs(rhythm - HELD) < 1.5 && missed / frames.length < 0.05) return "full";
  return missed / frames.length > 0.25 || rhythm > 28 ? "low" : "full";
}

let tier: PerformanceTier | null = null;
const apply = (next: PerformanceTier) => {
  tier = next;
  if (next === "low") document.documentElement.dataset.performance = "low";
};

export function performanceTier(): PerformanceTier {
  if (tier === null) apply(declaredTier(navigator as Hints));
  return tier!;
}

/** Counts the frames of the first few transitions, then stops for good. */
export function watchFrames(): () => void {
  if (performanceTier() === "low") return () => {};
  const frames: number[] = [];
  let last = 0, until = 0, handle = 0;
  const tick = (now: number) => {
    if (last && now - last < ASLEEP) frames.push(now - last);
    last = now;
    if (frames.length >= 90) { stop(); apply(measuredTier(frames)); return; }
    handle = now < until ? requestAnimationFrame(tick) : 0;
  };
  const start = () => {
    until = performance.now() + 500;
    if (!handle && !document.hidden) { last = 0; handle = requestAnimationFrame(tick); }
  };
  const stop = () => {
    cancelAnimationFrame(handle);
    document.removeEventListener("transitionrun", start);
    document.removeEventListener("animationstart", start);
  };
  document.addEventListener("transitionrun", start);
  document.addEventListener("animationstart", start);
  return stop;
}
