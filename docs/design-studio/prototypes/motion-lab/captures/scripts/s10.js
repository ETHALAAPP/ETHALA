const L = require('./lib'); const { CAP, fs } = L; const R = {};
const st = () => { const sp = document.querySelector('.spinner'); const box = document.querySelector('[data-motion=map-loader]'); const ld = document.querySelector('[data-motion=map-loading]'), er = document.querySelector('[data-motion=map-error]'); const cv = document.querySelector('[data-motion=map-canvas]');
  return { loadingShown: !ld.hidden, errorShown: !er.hidden, canvasReady: cv.classList.contains('is-ready'), canvasOpacity: getComputedStyle(cv).opacity, offscreenCls: box.classList.contains('is-offscreen'), spinState: getComputedStyle(sp).animationPlayState, spinAnim: sp.getAnimations().map(a => a.playState).join(','), focus: document.activeElement.tagName + '|' + (document.activeElement.textContent || '').trim().slice(0, 20), loadingRole: ld.getAttribute('role'), status: document.querySelector('[data-motion-status=loading]').textContent }; };
(async () => {
  const b = await L.chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const c = await L.ctx(b, { w, h, video: w === 390 ? `${CAP}/video/loading-390` : undefined }); const p = await c.newPage(); L.watch(p, 'load-' + w); await L.open(p); await L.settle(p); const r = R[w] = {};
    await p.evaluate(() => document.querySelector('#loading').scrollIntoView()); await p.waitForTimeout(500);
    const sample = async (name, ms) => { const out = []; const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await p.evaluate(st); out.push([Date.now() - t0, s.loadingShown, s.errorShown, s.canvasReady]); await p.waitForTimeout(50); } return out; };
    const first = (arr, i) => { const x = arr.find(a => a[i]); return x ? x[0] : null; };
    await p.click('[data-motion-control=load-fast]'); let s = await sample('fast', 600); r.fast = { indicatorEverShown: s.some(x => x[1]), readyAtMs: first(s, 3), end: await p.evaluate(st) };
    await p.locator('#loading').screenshot({ path: `${CAP}/loading/${w}-fast-ready.png` });
    await p.click('[data-motion-control=load-slow]'); s = await sample('slow', 2600); r.slow = { indicatorShownAtMs: first(s, 1), indicatorHiddenAfterReady: !(await p.evaluate(st)).loadingShown, readyAtMs: first(s, 3), roleStatus: (await p.evaluate(st)).loadingRole };
    await p.click('[data-motion-control=load-slow]'); await p.waitForTimeout(700); r.slowMid = await p.evaluate(st); await p.locator('#loading').screenshot({ path: `${CAP}/loading/${w}-slow-indicator.png` });
    // scroll away during the slow load
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400); r.slowOffscreen = await p.evaluate(st);
    await p.evaluate(() => document.querySelector('#loading').scrollIntoView()); await p.waitForTimeout(400); r.slowBack = await p.evaluate(st);
    await p.waitForTimeout(1500);
    // fail
    await p.click('[data-motion-control=load-fail]'); await p.focus('[data-motion-control=load-fail]'); s = await sample('fail', 1700); r.fail = { indicatorShownAtMs: first(s, 1), errorAtMs: first(s, 2), end: await p.evaluate(st) };
    await p.locator('#loading').screenshot({ path: `${CAP}/loading/${w}-fail.png` });
    r.failMsg = await p.evaluate(() => document.querySelector('[data-motion=map-error]').textContent.trim().replace(/\s+/g, ' '));
    r.failRole = await p.evaluate(() => document.querySelector('[data-motion=map-error]').getAttribute('role') + '|' + document.querySelector('[data-motion=map-error]').getAttribute('aria-live'));
    await p.click('[data-load-retry]'); await p.waitForTimeout(500); r.afterRetry = await p.evaluate(st);
    // list usable? 
    r.listUsable = await p.evaluate(() => { const l = document.querySelector('#loading ul, #loading .row, #loading button.row'); return !!l; });
    r.docW = await p.evaluate(() => document.documentElement.scrollWidth);
    await c.close();
  }
  fs.writeFileSync(`${CAP}/loading/loading-results.json`, JSON.stringify(R, null, 1)); L.flushSink('s10'); await b.close();
})();
