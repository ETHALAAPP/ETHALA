const L = require('./lib'); const { CAP, fs } = L; const R = {};
const geom = () => {
  const rail = document.querySelector('[data-motion=rail]'); const out = { steps: [], lines: [], overlaps: [] };
  const inter = (a, b) => !(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5);
  rail.querySelectorAll('.step').forEach(li => { const knot = li.querySelector('.knot').getBoundingClientRect(); const row = li.querySelector('.step-row');
    const textEls = [...row.querySelectorAll('*')].filter(e => !e.closest('.knot') && e.children.length === 0 && e.textContent.trim());
    const rects = textEls.map(e => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 18), l: Math.round(b.left), r: Math.round(b.right), top: Math.round(b.top), bot: Math.round(b.bottom), b }; });
    out.steps.push({ id: li.dataset.step, state: li.dataset.state, knotCx: Math.round(knot.left + knot.width / 2), knotL: Math.round(knot.left), knotR: Math.round(knot.right), texts: rects.map(({ b, ...x }) => x) });
    rects.forEach(t => { if (inter(knot, t.b)) out.overlaps.push(['knot/text', li.dataset.step, t.t]); });
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (inter(rects[i].b, rects[j].b)) out.overlaps.push(['text/text', li.dataset.step, rects[i].t, rects[j].t]);
  });
  rail.querySelectorAll('[data-line]').forEach(p => { const b = p.getBoundingClientRect(); out.lines.push({ id: p.dataset.line, cx: Math.round(b.left + b.width / 2), top: Math.round(b.top), bot: Math.round(b.bottom), d: p.getAttribute('d') }); });
  // line vs text overlap
  out.lines.forEach(l => rail.querySelectorAll('.step-row *').forEach(e => { if (e.closest('.knot') || e.children.length || !e.textContent.trim()) return; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); if (b.width && l.cx >= b.left - 1 && l.cx <= b.right + 1 && b.bottom > l.top && b.top < l.bot) out.overlaps.push(['line/text', l.id, e.textContent.trim().slice(0, 18)]); }));
  out.docW = document.documentElement.scrollWidth; out.dir = document.querySelector('[data-motion=rail-scope]').dir;
  out.knotInfo = [...rail.querySelectorAll('.step')].map(li => { const k = li.querySelector('.knot'); return li.dataset.step + ':' + getComputedStyle(k).transform; });
  return out; };
const st = () => ({ states: [...document.querySelectorAll('[data-motion=rail] .step')].map(l => l.dataset.step + '=' + l.dataset.state), current: document.querySelector('.step.is-current')?.dataset.step, aria: [...document.querySelectorAll('[aria-current=step]')].length, line: document.querySelector('[data-rail-line]').textContent, failure: !!document.querySelector('[data-motion=rail-detail] [data-motion=save-failure]'), focus: (document.activeElement.getAttribute('data-motion') || document.activeElement.id || document.activeElement.tagName), lab: document.querySelector('[data-motion-status=rail]').textContent });
(async () => {
  const b = await L.chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const lang of ['fr', 'ar']) for (const mode of ['ok', 'fail']) {
    const key = `${w}-${lang}-${mode}`; const c = await L.ctx(b, { w, h }); const p = await c.newPage(); L.watch(p, 'rail-' + key);
    await L.open(p, lang === 'ar' ? '?lang=ar' : ''); await L.settle(p); const r = R[key] = {};
    await p.evaluate(() => document.querySelector('#rail').scrollIntoView()); await p.waitForTimeout(300);
    await p.check(`input[name=rail-mode][value=${mode}]`);
    r.beforeGeom = await p.evaluate(geom); r.before = await p.evaluate(st);
    await p.locator('#rail').screenshot({ path: `${CAP}/rail/${key}-before.png` });
    await p.click('[data-motion-control=rail-complete]'); await p.waitForTimeout(150); r.during150 = await p.evaluate(st); await p.waitForTimeout(250); r.at400 = await p.evaluate(st);
    await p.waitForTimeout(600);
    r.after = await p.evaluate(st); r.afterGeom = await p.evaluate(geom);
    await p.locator('#rail').screenshot({ path: `${CAP}/rail/${key}-after.png` });
    if (mode === 'fail') { await p.click('[data-f=retry]'); await p.waitForTimeout(700); r.retry = await p.evaluate(st); await p.locator('#rail').screenshot({ path: `${CAP}/rail/${key}-after-retry.png` }); }
    await c.close();
  }
  fs.writeFileSync(`${CAP}/rail/rail-results.json`, JSON.stringify(R, null, 1)); L.flushSink('s7'); await b.close();
})();
