const L = require('./lib'); const { CAP, fs } = L; const R = {};
(async () => {
  const b = await L.chromium.launch(); const c = await L.ctx(b, { w: 390, h: 844 }); const p = await c.newPage(); L.watch(p, 'load390b'); await L.open(p); await L.settle(p);
  const st = () => p.evaluate(() => ({ off: document.querySelector('[data-motion=map-loader]').classList.contains('is-offscreen'), spin: document.querySelector('.spinner').getAnimations().map(a => a.playState).join(), shown: !document.querySelector('[data-motion=map-loading]').hidden, mapTop: Math.round(document.querySelector('[data-motion=map-loader]').getBoundingClientRect().top) }));
  await p.evaluate(() => document.querySelector('#loading').scrollIntoView()); await p.click('[data-motion-control=load-slow]');
  await p.evaluate(() => document.querySelector('[data-motion=map-loader]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(700); R.mapInView = await st();
  await p.locator('[data-motion=map-loader]').screenshot({ path: `${CAP}/loading/390-slow-indicator-map-in-view.png` });
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400); R.scrolledAway = await st();
  await p.evaluate(() => document.querySelector('[data-motion=map-loader]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); R.scrolledBack = await st();
  // backdrop click for sheet
  await p.evaluate(() => document.querySelector('[data-motion=sheet-frame]').scrollIntoView({ block: 'center' })); await p.click('#filters-trigger'); await p.waitForTimeout(400);
  const bd = await p.locator('[data-motion=sheet-backdrop]').boundingBox(); const sh = await p.locator('[data-motion=sheet]').boundingBox(); R.bd = [bd, sh];
  await p.mouse.click(bd.x + bd.width / 2, bd.y + 10); await p.waitForTimeout(400);
  R.backdrop = await p.evaluate(() => ({ hidden: document.querySelector('[data-motion=sheet]').hidden, focus: document.activeElement.id, expanded: document.querySelector('#filters-trigger').getAttribute('aria-expanded') }));
  // page never scrolls from map selection
  await p.evaluate(() => document.querySelector('#selection').scrollIntoView()); await p.click('.sel-display button[data-view=map]');
  R.scrollBefore = await p.evaluate(() => scrollY); await p.click('.marker[data-id=nadia]'); await p.waitForTimeout(500); R.scrollAfter = await p.evaluate(() => scrollY);
  fs.writeFileSync(`${CAP}/loading/loading-extra-390.json`, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R)); L.flushSink('s10b'); await b.close();
})();
