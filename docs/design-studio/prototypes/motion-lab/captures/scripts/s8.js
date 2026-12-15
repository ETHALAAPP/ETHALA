const L = require('./lib'); const { CAP, fs } = L; const R = {};
const seg = () => { const tabs = [...document.querySelectorAll('.seg [role=tab]')]; const cap = document.querySelector('[data-motion=segmented-capsule]').getBoundingClientRect();
  const sel = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'); const sr = tabs[sel].getBoundingClientRect();
  return { selected: sel, focus: tabs.indexOf(document.activeElement), tabindex: tabs.map(t => t.tabIndex), panelsHidden: [...document.querySelectorAll('[role=tabpanel]')].map(p => p.hidden), capsuleLeft: Math.round(cap.left), selLeft: Math.round(sr.left), aligned: Math.abs(cap.left - sr.left) < 8 || Math.abs(cap.right - sr.right) < 8, capsuleTransform: getComputedStyle(document.querySelector('[data-motion=segmented-capsule]')).transform, navDir: getComputedStyle(document.querySelector('.seg')).getPropertyValue('--nav-dir') }; };
const bar = () => { const links = [...document.querySelectorAll('.bbar a')]; const cap = document.querySelector('[data-motion=tab-capsule]').getBoundingClientRect(); const cur = links.findIndex(a => a.getAttribute('aria-current') === 'page'); const r = links[cur].getBoundingClientRect(); return { current: cur, capLeft: Math.round(cap.left), curLeft: Math.round(r.left), capW: Math.round(cap.width), curW: Math.round(r.width), aligned: Math.abs((cap.left + cap.width / 2) - (r.left + r.width / 2)) < 6, labels: links.map(a => a.textContent.trim().slice(0, 14)), caption: document.querySelector('[data-screen-caption]').textContent }; };
(async () => {
  const b = await L.chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const rtl of [false, true]) {
    const key = `${w}-${rtl ? 'rtl' : 'ltr'}`; const c = await L.ctx(b, { w, h }); const p = await c.newPage(); L.watch(p, 'tabs-' + key); await L.open(p); await L.settle(p); const r = R[key] = {};
    await p.evaluate(() => document.querySelector('#tabs').scrollIntoView()); if (rtl) await p.click('[data-motion-control=tabs-rtl]'); await p.waitForTimeout(400);
    r.dir = await p.evaluate(() => document.querySelector('[data-motion=tabs-scope]').dir);
    r.segInit = await p.evaluate(seg); r.barInit = await p.evaluate(bar);
    await p.locator('#tabs').screenshot({ path: `${CAP}/tabs/${key}-initial.png` });
    // segmented keyboard
    await p.focus('#seg-tab-0'); const steps = [];
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'End', 'Home', 'ArrowLeft', 'ArrowDown']) { await p.keyboard.press(k); await p.waitForTimeout(300); steps.push([k, await p.evaluate(seg)]); }
    r.segKeys = steps.map(([k, s]) => ({ key: k, selected: s.selected, focus: s.focus, aligned: s.aligned, tabindex: s.tabindex.join(','), panels: s.panelsHidden.join(',') }));
    await p.locator('#tabs').screenshot({ path: `${CAP}/tabs/${key}-seg-after-keys.png` });
    r.segCapsuleTransforms = steps.slice(0, 2).map(x => x[1].capsuleTransform);
    // mid-flight capsule position sampling on click (translateX only?)
    await p.evaluate(() => { const cap = document.querySelector('[data-motion=segmented-capsule]'); window.__s = []; const t0 = performance.now(); const f = () => { const m = getComputedStyle(cap).transform; window.__s.push([Math.round(performance.now() - t0), m]); if (performance.now() - t0 < 400) requestAnimationFrame(f); }; window.__go = () => requestAnimationFrame(f); });
    await p.evaluate(() => { window.__go(); document.querySelector('#seg-tab-' + (document.querySelector('#seg-tab-0').getAttribute('aria-selected') === 'true' ? 1 : 0)).click(); }); await p.waitForTimeout(500);
    r.capsuleSamples = (await p.evaluate(() => window.__s)).filter((_, i) => i % 3 === 0).slice(0, 12);
    // bar: keyboard tab+Enter and capsule
    await p.focus('.bbar li:nth-child(1) a, .bbar a'); const barSteps = [];
    for (let i = 0; i < 3; i++) { await p.keyboard.press('Tab'); }
    r.barFocus = await p.evaluate(() => document.activeElement.textContent.trim().slice(0, 14)); await p.keyboard.press('Enter'); await p.waitForTimeout(400); r.barAfterEnter = await p.evaluate(bar);
    r.barFocusOutline = await p.evaluate(() => getComputedStyle(document.activeElement).outline);
    await p.locator('#tabs').screenshot({ path: `${CAP}/tabs/${key}-bar-after-enter.png` });
    r.docW = await p.evaluate(() => document.documentElement.scrollWidth);
    await c.close();
  }
  fs.writeFileSync(`${CAP}/tabs/tabs-results.json`, JSON.stringify(R, null, 1)); L.flushSink('s8'); await b.close();
})();
