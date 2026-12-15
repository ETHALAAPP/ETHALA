const L = require('./lib'); const { CAP, fs } = L; const R = {};
(async () => {
  const b = await L.chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const c = await L.ctx(b, { w, h }); const p = await c.newPage(); L.watch(p, 'page-' + w); await L.open(p); await L.settle(p); const r = R[w] = {};
    await p.evaluate(() => document.querySelector('#page').scrollIntoView()); await p.waitForTimeout(600);
    const read = async () => p.evaluate(() => { const pg = document.querySelector('[data-motion=page]'); return { cls: pg.className, transformComputed: getComputedStyle(pg).transform, fill: getComputedStyle(pg).animationFillMode, anim: getComputedStyle(pg).animationName + ' ' + getComputedStyle(pg).animationDuration, checkTransform: document.querySelector('[data-check=transform]').textContent, checkBar: document.querySelector('[data-check=bar]').textContent, barBottomGap: (() => { const fr = document.querySelector('[data-motion=page-frame]').getBoundingClientRect(), bar = document.querySelector('[data-motion=page-action-bar]'); return bar ? Math.round(bar.getBoundingClientRect().bottom - fr.bottom) : null; })() }; });
    // correct (backwards)
    await p.click('[data-motion-control=page-go-profile]'); await p.waitForTimeout(100); r.backwards_t100 = await p.evaluate(() => getComputedStyle(document.querySelector('[data-motion=page]')).transform); await p.waitForTimeout(700); r.backwards = await read();
    await p.locator('#page').screenshot({ path: `${CAP}/page/${w}-backwards-ok.png` });
    // faulty (both)
    await p.click('[data-motion-control=page-faulty]'); await p.waitForTimeout(100); r.both_t100 = await p.evaluate(() => getComputedStyle(document.querySelector('[data-motion=page]')).transform); await p.waitForTimeout(800); r.both = await read();
    await p.locator('#page').screenshot({ path: `${CAP}/page/${w}-both-faulty.png` });
    // faulty off + requests
    await p.click('[data-motion-control=page-faulty]'); await p.waitForTimeout(800); await p.click('[data-motion-control=page-go-requests]'); await p.waitForTimeout(700); r.requests = await read();
    r.docW = await p.evaluate(() => document.documentElement.scrollWidth);
    await c.close();
  }
  fs.writeFileSync(`${CAP}/page/page-results.json`, JSON.stringify(R, null, 1)); L.flushSink('s9'); await b.close();
})();
