const L = require('./lib'); const { CAP, fs } = L;
const profiles = [['390-cpu4x-replay', 390, 844, 4, 'replay'], ['390-cpu1x-replay', 390, 844, 1, 'replay'], ['1440-cpu1x-load', 1440, 900, 1, 'load'], ['1440-cpu1x-replay', 1440, 900, 1, 'replay']];
const INIT = () => {
  window.__fr = []; window.__lt = []; window.__loaf = []; window.__thr = null;
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true }); } catch (e) { window.__ltErr = String(e); }
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__loaf.push([e.startTime, e.duration, e.blockingDuration]))).observe({ type: 'long-animation-frame', buffered: true }); } catch (e) { window.__loafErr = String(e); }
  window.__cls = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  const tick = t => { window.__fr.push(t); if (!window.__thr) { const a = document.getAnimations && document.getAnimations().find(x => x.effect && x.effect.target && x.effect.target.classList && x.effect.target.classList.contains('sig-thread')); if (a) window.__thr = a.startTime; } if (t < 20000) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
};
(async () => {
  const b = await L.chromium.launch(); const res = {};
  for (const [name, w, h, rate, mode] of profiles) {
    res[name] = [];
    for (let run = 1; run <= 3; run++) {
      const c = await L.ctx(b, { w, h }); const p = await c.newPage(); L.watch(p, 'perf-' + name);
      await p.addInitScript(INIT);
      const cdp = await c.newCDPSession(p);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      await cdp.send('Performance.enable');
      const tracePath = `${CAP}/perf/trace-${name}-run${run}.json`;
      const cats = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'cc', 'viz'];
      if (mode === 'load') { await b.startTracing(p, { path: tracePath, categories: cats }); await p.goto(L.URL); await p.waitForSelector('html[data-motion-ready="true"]'); }
      else { await p.goto(L.URL); await p.waitForSelector('html[data-motion-ready="true"]'); await L.settle(p);
        await p.evaluate(() => document.querySelector('.sig').scrollIntoView()); await p.waitForTimeout(800);
        await p.evaluate(() => { window.__fr.length = 0; window.__lt.length = 0; window.__loaf.length = 0; window.__thr = null; window.__cls = 0; window.__fr.push(0); });
        await b.startTracing(p, { path: tracePath, categories: cats }); await p.evaluate(() => window.motionLab.replay('signature')); }
      await p.waitForTimeout(3500);
      const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
      const d = await p.evaluate(() => ({ fr: window.__fr, lt: window.__lt, loaf: window.__loaf, ltErr: window.__ltErr, loafErr: window.__loafErr, thrStart: window.__thr, cls: window.__cls, state: document.querySelector('.sig').dataset.motionState }));
      await b.stopTracing();
      // stats over animation window
      const t0 = d.thrStart; const win = d.fr.filter(t => t0 != null && t >= t0 && t <= t0 + 1700);
      const dt = win.slice(1).map((t, i) => t - win[i]);
      const sorted = [...dt].sort((a, b) => a - b);
      const q = f => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))] : null;
      // trace tasks
      const ev = JSON.parse(fs.readFileSync(tracePath)).traceEvents || JSON.parse(fs.readFileSync(tracePath));
      const tasks = ev.filter(e => e.name === 'RunTask' && e.ph === 'X');
      const rendererMain = {}; ev.filter(e => e.name === 'thread_name').forEach(e => rendererMain[e.pid + ':' + e.tid] = e.args.name);
      const mainTasks = tasks.filter(e => rendererMain[e.pid + ':' + e.tid] === 'CrRendererMain');
      const longTr = mainTasks.filter(e => e.dur > 50000).map(e => +(e.dur / 1000).toFixed(1));
      const maxMain = mainTasks.reduce((a, e) => Math.max(a, e.dur), 0) / 1000;
      const paints = ev.filter(e => e.name === 'Paint' && e.ph === 'X').length;
      const rec = { run, thrAnimStartMs: t0, framesInWindow: win.length, frameDeltaMs: { median: q(0.5), p95: q(0.95), max: sorted.length ? sorted[sorted.length - 1] : null, over16_7: dt.filter(x => x > 16.7 + 1).length, over33: dt.filter(x => x > 33.4).length, over50: dt.filter(x => x > 50).length },
        longtaskAPI: d.lt, longtaskErr: d.ltErr, loaf: d.loaf, loafErr: d.loafErr, traceMainTasksOver50ms: longTr, traceMaxMainTaskMs: +maxMain.toFixed(1), tracePaintEvents: paints, cls: d.cls,
        cdp: { TaskDuration: m.TaskDuration, ScriptDuration: m.ScriptDuration, LayoutDuration: m.LayoutDuration, RecalcStyleDuration: m.RecalcStyleDuration, LayoutCount: m.LayoutCount, RecalcStyleCount: m.RecalcStyleCount }, endState: d.state };
      res[name].push(rec); console.log(name, run, JSON.stringify(rec.frameDeltaMs), 'lt', JSON.stringify(d.lt), 'maxTask', rec.traceMaxMainTaskMs);
      await c.close();
    }
  }
  fs.writeFileSync(`${CAP}/perf/perf-results.json`, JSON.stringify(res, null, 1)); L.flushSink('s2'); await b.close();
})();
