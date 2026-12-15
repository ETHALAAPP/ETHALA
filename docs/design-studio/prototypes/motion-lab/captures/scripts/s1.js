const L = require('./lib'); const { CAP } = L;
const cfgs = [['fr-1440', 1440, 900, ''], ['ar-1440', 1440, 900, '?lang=ar'], ['fr-390', 390, 844, '']];
(async () => {
  const b = await L.chromium.launch(); const out = {};
  for (const [name, w, h, q] of cfgs) {
    const vdir = `${CAP}/video/sig-${name}`;
    const c = await L.ctx(b, { w, h, video: vdir }); const p = await c.newPage(); L.watch(p, 'sig-' + name);
    await L.open(p, q); await L.settle(p);
    const r = {}; console.log('start',name);
    // real-time pass: poll state at load
    r.initial = await p.evaluate(() => ({ state: document.querySelector('.sig').dataset.motionState, anims: document.getAnimations().length }));
    // reload to test click at ~300ms of the thread animation
    await p.evaluate(() => window.motionLab.replay('signature'));
    await p.evaluate(() => new Promise(res => { const a = () => { const an = document.getAnimations().find(x => x.effect && x.effect.target && x.effect.target.classList.contains('sig-thread')); if (an && an.currentTime >= 300) res(); else requestAnimationFrame(a); }; a(); }));
    const t0 = await p.evaluate(() => document.getAnimations().find(x => x.effect.target.classList.contains('sig-thread')).currentTime);
    try { await p.click('[data-sig-action]', { timeout: 3000 }); r.click = 'ok'; } catch (e) { r.click = 'FAIL ' + e.message.split('\n')[0]; }
    r.clickAnimTimeAtDispatch = t0;
    r.statusAfterClick = await p.textContent('[data-motion-status="signature"]');
    console.log('clicked',r.click); r.stateAtClick = await p.evaluate(() => document.querySelector('.sig').dataset.motionState);
    r.statusStillRunning = r.stateAtClick;
    await p.waitForTimeout(2200);
    r.final = await p.evaluate(() => document.querySelector('.sig').dataset.motionState);
    console.log('scrub');
    const stage = p.locator('[data-motion="signature"]');
    await p.evaluate(() => window.motionLab.replay('signature'));
    await p.evaluate(() => { document.getAnimations().forEach(a => a.pause()); });
    r.filmstrip = [];
    for (const t of [0, 150, 400, 800, 1200, 1600, 2000]) {
      await p.evaluate(t => document.getAnimations().forEach(a => { a.currentTime = t; }), t);
      await p.waitForTimeout(60);
      const f = `${CAP}/filmstrip/sig-${name}-${String(t).padStart(4, '0')}ms.png`;
      await stage.screenshot({ path: f });
      r.filmstrip.push(f);
    }
    await p.evaluate(() => document.getAnimations().forEach(a => a.play()));
    await p.waitForTimeout(2000);
    r.pathLen = await p.evaluate(() => document.querySelector('.sig-thread').getAttribute('d').length);
    // resize test (desktop only)
    console.log('resize'); if (w === 1440) {
      await p.evaluate(() => window.motionLab.replay('signature'));
      await p.evaluate(() => new Promise(res => { const a = () => { const an = document.getAnimations().find(x => x.effect && x.effect.target && x.effect.target.classList.contains('sig-thread')); if (an && an.currentTime >= 600) { window.__thr = an; window.__d0 = document.querySelector('.sig-thread').getAttribute('d'); window.__t0 = an.currentTime; res(); } else requestAnimationFrame(a); }; a(); }));
      await p.setViewportSize({ width: 1024, height: 900 });
      await p.waitForTimeout(150);
      r.resize = await p.evaluate(() => { const an = window.__thr; return { sameAnimObject: document.getAnimations().includes(an), timeAtResizeStart: window.__t0, timeNow: an.currentTime, playState: an.playState, pathChanged: window.__d0 !== document.querySelector('.sig-thread').getAttribute('d'), state: document.querySelector('.sig').dataset.motionState, stageW: document.querySelector('.sig').clientWidth, svgViewBox: document.querySelector('.sig-layer').getAttribute('viewBox') }; });
      await p.waitForTimeout(1800);
      r.resizeEnd = await p.evaluate(() => document.querySelector('.sig').dataset.motionState);
      await stage.screenshot({ path: `${CAP}/filmstrip/sig-${name}-after-resize-1024.png` });
    }
    await c.close(); // flush video
    out[name] = r;
  }
  require('fs').writeFileSync(`${CAP}/signature-results.json`, JSON.stringify(out, null, 1));
  L.flushSink('s1'); console.log(JSON.stringify(out, null, 1)); await b.close();
})();
