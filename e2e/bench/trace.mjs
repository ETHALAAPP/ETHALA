/* ---------------------------------------------------------------------------
   READING WHAT HAPPENED — shared by the phone (`../mobile-perf.mjs`) and the
   emulated screen (`run.mjs`), so that both say the same thing with the same
   words.

   Two different things are counted, and never mixed:
   - what reached the SCREEN: the compositor's own report of each frame
     (« PipelineReporter »: presented, or dropped);
   - what the page's main thread did meanwhile: its tasks, by kind.
   A frame counted by the page itself (`requestAnimationFrame`) is neither: it
   says when the page could draw, not when anything was shown.
   ------------------------------------------------------------------------ */
export const CATEGORIES = ["benchmark", "devtools.timeline", "disabled-by-default-devtools.timeline", "blink.user_timing", "blink.animations", "input"];

/** Records what `run` does, from just before it to just after it. */
export async function record(root, page, run, { categories = [], keep } = {}) {
  await root.send("Tracing.start", { transferMode: "ReturnAsStream", traceConfig: { includedCategories: [...CATEGORIES, ...categories], excludedCategories: ["*"], recordMode: "recordContinuously" } });
  let failed = null;
  await page.evaluate(() => performance.mark("perf:from"));
  await run().catch((error) => { failed = error; });
  await page.evaluate(() => performance.mark("perf:to"));
  const complete = new Promise((ok) => root.once("Tracing.tracingComplete", ok));
  await root.send("Tracing.end");
  const { stream } = await complete;
  let text = "";
  for (;;) {
    const part = await root.send("IO.read", { handle: stream, size: 4 << 20 });
    text += part.base64Encoded ? Buffer.from(part.data, "base64").toString() : part.data;
    if (part.eof) break;
  }
  await root.send("IO.close", { handle: stream });
  /* Said once the recording is closed: the next scenario has its own. */
  if (failed) throw failed;
  if (keep) (await import("node:fs")).writeFileSync(keep, text);
  return JSON.parse(text).traceEvents;
}

const at = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;
const KINDS = {
  script: ["FunctionCall", "FireAnimationFrame", "EvaluateScript", "TimerFire", "RunMicrotasks", "EventDispatch", "v8.compile"],
  style: ["UpdateLayoutTree"],
  layout: ["Layout"],
  paint: ["Paint", "PrePaint"],
  composite: ["Layerize", "Commit", "UpdateLayer", "CompositeLayers"],
};

export function read(events, { gaps: sayGaps = false } = {}) {
  const mark = (name) => events.find((e) => e.name === name && e.cat.includes("user_timing"));
  const from = mark("perf:from"), to = events.findLast((e) => e.name === "perf:to" && e.cat.includes("user_timing"));
  const inside = (e) => e.pid === to.pid && e.ts >= from.ts && e.ts <= to.ts;
  /* A frame's report is a pair of async events: its end is its presentation. */
  const open = new Map(), shown = [], missed = [];
  for (const e of events.filter((x) => x.pid === to.pid && x.name === "PipelineReporter").sort((a, b) => a.ts - b.ts)) {
    const id = e.id ?? e.id2?.local;
    if (e.ph === "b") open.set(id, e);
    else if (e.ph === "e" && open.has(id)) {
      const begun = open.get(id);
      open.delete(id);
      const report = begun.args?.chrome_frame_reporter ?? begun.args?.frame_reporter ?? {};
      if (begun.ts < from.ts || begun.ts > to.ts) continue;
      if (/PRESENTED/.test(report.state ?? "")) shown.push(e.ts);
      else if (/DROPPED/.test(report.state ?? "") && report.affects_smoothness) missed.push(begun.ts);
    }
  }
  shown.sort((a, b) => a - b);
  /* Nothing moving is not a slow frame: a pause counts only if a frame was due
     in it — the compositor says so itself, or a movement was under way as it
     began (one cut short by the freeze is never reported as dropped). */
  missed.sort((a, b) => a - b);
  const under = [], started = new Map();
  for (const e of events.filter((x) => inside(x) && x.name === "Animation").sort((a, b) => a.ts - b.ts)) {
    const id = e.id2?.local ?? e.id;
    if (e.ph === "b") started.set(id, e.ts);
    else if (e.ph === "e" && started.has(id)) { under.push([started.get(id), e.ts]); started.delete(id); }
  }
  started.forEach((start) => under.push([start, to.ts]));
  const due = (a, b) => missed.some((t) => t > a && t < b) || under.some(([start, end]) => start < a && end > a);
  const pairs = shown.slice(1).map((t, i) => [shown[i], t]);
  const gaps = pairs.filter(([a, b]) => b - a > 1000 && (b - a < 25000 || due(a, b))).map(([a, b]) => (b - a) / 1000).sort((a, b) => a - b);
  /* When each long one was, to see which moment costs. */
  if (sayGaps) console.log("   gaps over 40 ms:", pairs.filter(([a, b]) => b - a > 40000 && due(a, b)).map(([a, b]) => `${Math.round((a - from.ts) / 1000)}+${Math.round((b - a) / 1000)}`).join("  "));
  const main = events.filter((e) => inside(e) && e.tid === to.tid && e.ph === "X");
  /* How evenly the finger itself arrived: judder of the input is not the page's. */
  const moves = main.filter((e) => e.name === "EventDispatch" && e.args?.data?.type === "pointermove").map((e) => e.ts / 1000);
  const steps = moves.slice(1).map((t, i) => t - moves[i]).filter((ms) => ms < 100).sort((a, b) => a - b);
  /* The outermost only: a call inside a call is not counted twice. */
  const total = (names) => {
    let end = 0, sum = 0;
    for (const e of main.filter((x) => names.includes(x.name)).sort((a, b) => a.ts - b.ts || b.dur - a.dur)) {
      if (e.ts + 1 < end) continue;
      end = e.ts + e.dur;
      sum += e.dur;
    }
    return sum / 1000;
  };
  const tasks = main.filter((e) => e.name === "RunTask");
  const lengths = tasks.map((e) => e.dur / 1000);
  const long = tasks.filter((e) => e.dur > 50000).at(-1);
  /* What the browser itself measured of each press: from the finger to the
     next picture on the screen (Event Timing, to the nearest 8 ms). */
  const presses = events.filter((e) => inside(e) && e.name === "EventTiming" && e.args?.data?.interactionId).map((e) => e.args.data.duration);
  const moving = events.filter((e) => inside(e) && e.name === "Animation" && e.ph === "e").map((e) => e.ts);
  /* A screen giving way to another moves in pictures: the first frame shown
     once they are there is the one that answers the tap. */
  const pictured = events.filter((e) => inside(e) && e.name === "Animation" && e.ph === "b" && e.args?.data?.nodeName?.startsWith("::view-transition")).map((e) => e.ts);
  const begun = pictured.length ? shown.find((t) => t > Math.min(...pictured)) : undefined;
  return {
    frames: shown.length, p50: at(gaps, 0.5), p95: at(gaps, 0.95), worst: gaps.at(-1) ?? 0,
    late: gaps.filter((ms) => ms > 25).length, dropped: missed.length,
    /* What a freeze costs: the browser asks for no frame while it lasts, so
       hardly any is « dropped ». These are the ones that never came, at 60 a
       second, in the pauses where one was due. */
    lost: gaps.reduce((sum, ms) => sum + Math.max(0, Math.round(ms * 0.06) - 1), 0),
    ...Object.fromEntries(Object.entries(KINDS).map(([kind, names]) => [kind, total(names)])),
    raster: events.filter((e) => inside(e) && e.name === "RasterTask" && e.ph === "X").reduce((sum, e) => sum + e.dur, 0) / 1000,
    busy: lengths.reduce((sum, ms) => sum + ms, 0),
    longest: Math.max(0, ...lengths), long: lengths.filter((ms) => ms > 50).length, blocking: lengths.reduce((sum, ms) => sum + Math.max(0, ms - 50), 0),
    latency: Math.max(0, ...presses),
    /* From the start of the recording: the last movement played to its end, and
       the last task that could have been felt. */
    begins: begun ? (begun - from.ts) / 1000 : 0,
    done: moving.length ? (Math.max(...moving) - from.ts) / 1000 : 0, quiet: long ? (long.ts + long.dur - from.ts) / 1000 : 0,
    input95: at(steps, 0.95),
  };
}

export const middle = (values) => [...values].sort((a, b) => a - b)[values.length >> 1];

/* A timer is a few milliseconds wide (15 on Windows): the finger is paced by
   the clock itself, letting what was sent leave at each turn. */
const until = async (time) => { do await new Promise((next) => setImmediate(next)); while (performance.now() < time); };

/** A finger on the screen `cdp` speaks to: follows `path` ([ms, x, y]…), a
    point every 8 ms, straight between two. */
export const fingerOf = (cdp) => async (path, { lift = true } = {}) => {
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const sent = [touch("touchStart", path[0][1], path[0][2])];
  const start = performance.now(), end = path.at(-1)[0];
  for (let t = 8; t <= end; t += 8) {
    const i = path.findIndex(([ms]) => ms >= t);
    const [a, ax, ay] = path[i - 1], [b, bx, by] = path[i], k = (t - a) / (b - a);
    await until(start + t);
    sent.push(touch("touchMove", ax + (bx - ax) * k, ay + (by - ay) * k));
  }
  if (lift) sent.push(touch("touchEnd"));
  await Promise.all(sent);
};
