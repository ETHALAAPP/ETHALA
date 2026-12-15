const L = require('./lib'); const { CAP, fs } = L; const R = {};
(async () => {
  const b = await L.chromium.launch();
  for (const w of [320, 390, 1440]) for (const q of ['', '?lang=ar', '?reduced=1']) {
    const c = await L.ctx(b, { w, h: w === 1440 ? 900 : 800 }); const p = await c.newPage(); L.watch(p, `overflow-${w}${q}`); await L.open(p, q); await L.settle(p); await p.waitForTimeout(2200);
    R[`${w}${q}`] = await p.evaluate((w) => { const de = document.documentElement; const offenders = []; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1 || r.left < -1)) { let clipped = false; for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o !== 'visible') { const pr = n.getBoundingClientRect(); if (pr.right <= w + 1 && pr.left >= -1) { clipped = true; break; } } } if (!clipped) offenders.push((e.className.baseVal ?? e.className) + '|' + e.tagName + '|L' + Math.round(r.left) + 'R' + Math.round(r.right)); } }); return { scrollW: de.scrollWidth, clientW: de.clientWidth, bodyScrollW: document.body.scrollWidth, offenders: offenders.slice(0, 8), nOffenders: offenders.length }; }, w);
    await c.close();
  }
  fs.writeFileSync(`${CAP}/overflow/overflow-results.json`, JSON.stringify(R, null, 1)); L.flushSink('s11'); await b.close(); console.log(JSON.stringify(R, null, 1));
})();
